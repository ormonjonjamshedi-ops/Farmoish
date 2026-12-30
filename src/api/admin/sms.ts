import { formatMessage, type MessageKey } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Config } from '../config.js';
import type { Db } from '../db/database.js';
import { accounts, type SmsState } from '../db/schema.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { SMS, type SmsSender } from '../ports/sms.js';
import { CONFIG, DB } from '../tokens.js';

const TIMEOUT_MS = 10_000;

/** Sends a decision message and records whether the SMS service took it (AC39). */
@Injectable()
export class DecisionSms {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(SMS) private readonly sms: SmsSender,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /** The columns to save together with the new status, before the message goes out. */
  sending() {
    return { smsState: 'sending' as SmsState, smsStartedAt: this.clock.now() };
  }

  async send(account: { id: string; phone: string; lang: 'tg' | 'ru' | null }, key: MessageKey, values: Record<string, string>) {
    const text = formatMessage(key, account.lang ?? 'tg', { site: this.config.publicUrl, ...values });
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS); });
    const state: SmsState = await Promise.race([this.sms.send(account.phone, text), late]).then(() => 'sent', () => 'failed');
    clearTimeout(timer);
    await this.db.update(accounts).set({ smsState: state }).where(eq(accounts.id, account.id));
    return { smsFailed: state === 'failed' };
  }
}
