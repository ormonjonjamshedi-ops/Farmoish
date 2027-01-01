import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, ne } from 'drizzle-orm';
import { CodesService } from '../codes/codes.service.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { DB } from '../tokens.js';

@Injectable()
export class PasswordReset {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CodesService) private readonly codes: CodesService) {}

  /** Only a firm or shop that may sign in (approved or blocked) can get a new password this way; the admin's is the developer's job. */
  async account(phone: string) {
    const [found] = await this.db.select().from(accounts)
      .where(and(eq(accounts.phone, phone), inArray(accounts.status, ['approved', 'blocked']), ne(accounts.role, 'admin')));
    return found;
  }

  /** Every number is treated alike; only the SMS itself, sent after the answer, differs (plan D6). */
  async sendCode(phone: string) {
    const account = await this.account(phone);
    return this.codes.request(phone, 'reset', account?.lang ?? 'tg', { deliver: Boolean(account), background: true });
  }
}
