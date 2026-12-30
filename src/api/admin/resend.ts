import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, ne } from 'drizzle-orm';
import { generatePassword, hashPassword } from '../auth/passwords.js';
import { Sessions } from '../auth/sessions.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { DB } from '../tokens.js';
import { UUID } from './queries.js';
import { canResend } from './sms-state.js';
import { DecisionSms } from './sms.js';

@Injectable()
export class Resend {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(DecisionSms) private readonly messages: DecisionSms,
    @Inject(Sessions) private readonly sessions: Sessions,
  ) {}

  async run(id: string) {
    const [account] = UUID.test(id)
      ? await this.db.select().from(accounts).where(and(eq(accounts.id, id), ne(accounts.role, 'admin')))
      : [];
    if (!account || !canResend(account)) throw new ApiError(409, 'P19');

    if (account.status === 'rejected') {
      await this.db.update(accounts).set(this.messages.sending()).where(eq(accounts.id, id));
      return this.messages.send(account, 'P17', { reason: account.rejectReason ?? '' });
    }

    const password = generatePassword();
    // The condition is checked again while writing: the user may have just chosen an own password (AC64).
    const changed = await this.db.update(accounts)
      .set({ passwordHash: await hashPassword(password), ...this.messages.sending() })
      .where(and(eq(accounts.id, id), eq(accounts.passwordIsTemporary, true), isNull(accounts.rejectReason)))
      .returning({ id: accounts.id });
    if (!changed.length) throw new ApiError(409, 'P19');
    await this.sessions.revokeAll(id);
    return this.messages.send(account, 'P15', { password });
  }
}
