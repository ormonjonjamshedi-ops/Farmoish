import { textField } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { generatePassword, hashPassword } from '../auth/passwords.js';
import type { Db } from '../db/database.js';
import { accounts, files } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { FILES, type FileStore } from '../files/store.js';
import { field, phoneFrom } from '../input.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { UUID } from './queries.js';
import { DecisionSms } from './sms.js';

const sizeFrom = (body: unknown) => {
  const size = field(body, 'size');
  if (size !== 'small' && size !== 'large') throw new ApiError(400, 'P16', { field: 'size' });
  return size;
};

const textFrom = (body: unknown, name: string, emptyCode: 'P10' | 'P18') => {
  const value = field(body, name);
  if (typeof value !== 'string' || !value.trim()) throw new ApiError(400, emptyCode, { field: name });
  const parsed = textField.safeParse(value);
  if (!parsed.success) throw new ApiError(400, 'P28', { field: name });
  return parsed.data;
};

@Injectable()
export class Decisions {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(FILES) private readonly store: FileStore,
    @Inject(DecisionSms) private readonly messages: DecisionSms,
  ) {}

  async approve(id: string, body: unknown) {
    const pending = await this.pending(id);
    const size = pending.role === 'firm' ? sizeFrom(body) : null;
    const password = generatePassword();
    const account = await this.decide(id, {
      status: 'approved', size, passwordHash: await hashPassword(password), passwordIsTemporary: true,
    });
    return this.messages.send(account, 'P15', { password });
  }

  async reject(id: string, body: unknown) {
    const reason = textFrom(body, 'reason', 'P18');
    const account = await this.decide(id, { status: 'rejected', rejectReason: reason });
    return this.messages.send(account, 'P17', { reason });
  }

  async addFirm(body: unknown) {
    const name = textFrom(body, 'name', 'P10');
    const phone = phoneFrom(body);
    const size = sizeFrom(body);
    const password = generatePassword();
    const passwordHash = await hashPassword(password);
    const replaced: string[] = [];
    const account = await this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`account:${phone}`}, 0))`);
      const [old] = await tx.select().from(accounts).where(eq(accounts.phone, phone)).for('update');
      if (old && old.status !== 'rejected') throw new ApiError(409, 'P20');
      if (old) {
        const attached = await tx.select({ name: files.storedName }).from(files).where(eq(files.accountId, old.id));
        replaced.push(...attached.map((f) => f.name));
        await tx.delete(accounts).where(eq(accounts.id, old.id));
      }
      const now = this.clock.now();
      const [created] = await tx.insert(accounts).values({
        phone, name, size, role: 'firm', status: 'approved', passwordHash, passwordIsTemporary: true,
        submittedAt: now, decidedAt: now, ...this.messages.sending(),
      }).returning();
      return created!;
    });
    await Promise.all(replaced.map((file) => this.store.remove(file)));
    return this.messages.send(account, 'P15', { password });
  }

  private async pending(id: string) {
    const [account] = UUID.test(id)
      ? await this.db.select().from(accounts).where(and(eq(accounts.id, id), eq(accounts.status, 'pending')))
      : [];
    if (!account) throw new ApiError(409, 'P19');
    return account;
  }

  /** Changes a request only while it is still waiting, so two answers at once cannot both count (AC36). */
  private async decide(id: string, change: Partial<typeof accounts.$inferInsert>) {
    const [account] = UUID.test(id)
      ? await this.db.update(accounts)
          .set({ ...change, decidedAt: this.clock.now(), ...this.messages.sending() })
          .where(and(eq(accounts.id, id), eq(accounts.status, 'pending')))
          .returning()
      : [];
    if (!account) throw new ApiError(409, 'P19');
    return account;
  }
}
