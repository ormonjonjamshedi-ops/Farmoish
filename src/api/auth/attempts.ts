import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { loginAttempts } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';

const MAX_WRONG = 5;
const LOCK_MS = 15 * 60_000;

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** Counts wrong passwords per number, registered or not, so the answer reveals nothing (AC46, AC47). */
@Injectable()
export class LoginAttempts {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  /**
   * Runs one password check for the number at a time. `check` answers null for a wrong password.
   * It must read through `tx`: asking for a second connection here lets a few logins at once block all of them.
   */
  async guard<T>(phone: string, check: (tx: Tx) => Promise<T | null>): Promise<T> {
    const outcome = await this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`login:${phone}`}, 0))`);
      const now = this.clock.now();
      const [row] = await tx.select().from(loginAttempts).where(eq(loginAttempts.phone, phone));
      if (row?.lockedUntil && row.lockedUntil > now) return { refusal: 'locked' as const };
      const value = await check(tx);
      if (value !== null) {
        await tx.delete(loginAttempts).where(eq(loginAttempts.phone, phone));
        return { value };
      }
      const wrong = (row?.wrongInARow ?? 0) + 1;
      const locked = wrong >= MAX_WRONG;
      const state = { wrongInARow: locked ? 0 : wrong, lockedUntil: locked ? new Date(now.getTime() + LOCK_MS) : null };
      await tx.insert(loginAttempts).values({ phone, ...state }).onConflictDoUpdate({ target: loginAttempts.phone, set: state });
      return { refusal: locked ? ('locked' as const) : ('wrong' as const) };
    });
    if ('value' in outcome) return outcome.value as T;
    throw outcome.refusal === 'locked' ? new ApiError(429, 'P24') : new ApiError(400, 'P23');
  }

  async clear(phone: string) {
    await this.db.delete(loginAttempts).where(eq(loginAttempts.phone, phone));
  }
}
