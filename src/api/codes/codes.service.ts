import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { formatMessage, type Lang } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import type { Config } from '../config.js';
import type { Db } from '../db/database.js';
import { phoneCodes, type CodePurpose } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { SMS, type SmsSender } from '../ports/sms.js';
import { CONFIG, DB } from '../tokens.js';

export const RESEND_AFTER_SEC = 60;
const LIFETIME_MS = 5 * 60_000;
const DAY_MS = 24 * 3600_000;
const PER_DAY = 5;
const MAX_WRONG = 5;

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

@Injectable()
export class CodesService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(SMS) private readonly sms: SmsSender,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /**
   * Makes a new code and sends it. Within 60 seconds of the last request nothing is sent and the seconds left
   * come back. With `deliver: false` the request is counted like any other but no SMS goes out (AC50).
   */
  async request(phone: string, purpose: CodePurpose, lang: Lang, options: { deliver?: boolean; background?: boolean } = {}) {
    const { deliver = true, background = false } = options;
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const now = this.clock.now();

    const made = await this.locked(phone, purpose, async (tx) => {
      const same = and(eq(phoneCodes.phone, phone), eq(phoneCodes.purpose, purpose));
      const [last] = await tx.select().from(phoneCodes).where(same).orderBy(desc(phoneCodes.createdAt)).limit(1);
      const since = last ? (now.getTime() - last.createdAt.getTime()) / 1000 : Infinity;
      // Only a refused SMS is not counted: nothing went out, so the answer stays the same until a minute has passed (AC13).
      if (since < RESEND_AFTER_SEC && !last!.counted) return { refused: true };
      if (since < RESEND_AFTER_SEC) return { wait: Math.ceil(RESEND_AFTER_SEC - since) };

      const recent = await tx.select({ id: phoneCodes.id }).from(phoneCodes)
        .where(and(same, eq(phoneCodes.counted, true), gt(phoneCodes.createdAt, new Date(now.getTime() - DAY_MS))));
      if (recent.length >= PER_DAY) return { limit: true };

      await tx.update(phoneCodes).set({ cancelledAt: now }).where(and(same, isNull(phoneCodes.usedAt), isNull(phoneCodes.cancelledAt)));
      const [row] = await tx.insert(phoneCodes).values({
        phone, purpose, codeHmac: this.hmac(phone, purpose, code), createdAt: now, expiresAt: new Date(now.getTime() + LIFETIME_MS),
      }).returning({ id: phoneCodes.id });
      return { id: row!.id };
    });

    if ('wait' in made) return { retryAfterSec: made.wait! };
    if ('refused' in made) throw new ApiError(502, 'P06');
    if ('limit' in made) throw new ApiError(429, 'P05');

    if (deliver) {
      const sending = this.sms.send(phone, formatMessage('P01', lang, { code })).catch(async () => {
        // In the background (forgotten password) nothing may differ between numbers (AC50, AC65).
        if (background) return;
        // A refused request still starts the 60 seconds but is not one of the five (AC13).
        await this.db.update(phoneCodes).set({ counted: false, cancelledAt: now }).where(eq(phoneCodes.id, made.id));
        throw new ApiError(502, 'P06');
      });
      if (background) void sending.catch(() => {});
      else await sending;
    }
    return { retryAfterSec: RESEND_AFTER_SEC };
  }

  /** Uses up the code, or refuses with P03 (wrong or old) or P04 (fifth wrong try). */
  async check(phone: string, purpose: CodePurpose, code: unknown): Promise<void> {
    const now = this.clock.now();
    const refusal = await this.locked(phone, purpose, async (tx) => {
      const [current] = await tx.select().from(phoneCodes)
        .where(and(eq(phoneCodes.phone, phone), eq(phoneCodes.purpose, purpose), isNull(phoneCodes.usedAt), isNull(phoneCodes.cancelledAt)))
        .orderBy(desc(phoneCodes.createdAt)).limit(1);
      if (!current || current.expiresAt <= now) return 'P03' as const;
      if (typeof code === 'string' && this.matches(current.codeHmac, this.hmac(phone, purpose, code))) {
        await tx.update(phoneCodes).set({ usedAt: now }).where(eq(phoneCodes.id, current.id));
        return null;
      }
      const wrongTries = current.wrongTries + 1;
      const spent = wrongTries >= MAX_WRONG;
      await tx.update(phoneCodes).set({ wrongTries, cancelledAt: spent ? now : null }).where(eq(phoneCodes.id, current.id));
      return spent ? ('P04' as const) : ('P03' as const);
    });
    if (refusal) throw new ApiError(400, refusal, { field: 'code' });
  }

  /** Requests and guesses for one number and purpose run one at a time. */
  private locked<T>(phone: string, purpose: CodePurpose, work: (tx: Tx) => Promise<T>) {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`code:${purpose}:${phone}`}, 0))`);
      return work(tx);
    });
  }

  private hmac(phone: string, purpose: CodePurpose, code: string) {
    return createHmac('sha256', this.config.appSecret).update(`${phone}:${purpose}:${code}`).digest('hex');
  }

  private matches(a: string, b: string) {
    return timingSafeEqual(Buffer.from(a), Buffer.from(b));
  }
}
