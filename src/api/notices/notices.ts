import type { MessageKey, Notice } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, isNull, lte, sql } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, notices, orders } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export interface NewNotice { accountId: string; orderId: string; code: MessageKey; day?: string | null; reason?: string | null; createdAt: Date }

/** Written in the same transaction as the change it tells about, so neither happens alone (plan D10). */
export const notify = (tx: Tx, ...rows: NewNotice[]) => tx.insert(notices).values(rows);

/** One's own notifications. */
@Injectable()
export class Notices {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  async list(accountId: string): Promise<{ items: Notice[] }> {
    // The name is the other side's: the one who did it.
    const other = sql`case when ${orders.shopId} = ${notices.accountId} then ${orders.firmId} else ${orders.shopId} end`;
    const rows = await this.db.select({ notice: notices, number: orders.number, name: accounts.name }).from(notices)
      .innerJoin(orders, eq(orders.id, notices.orderId))
      .innerJoin(accounts, eq(accounts.id, other))
      .where(eq(notices.accountId, accountId))
      .orderBy(desc(notices.createdAt), desc(notices.id));
    return {
      items: rows.map(({ notice: { id, code, orderId, day, reason, createdAt, readAt }, number, name }) => ({
        id, code, orderId, number, name, ...(day && { day }), ...(reason && { reason }), createdAt: createdAt.toISOString(), read: readAt !== null,
      })),
    };
  }

  async unread(accountId: string): Promise<number> {
    const [row] = await this.db.select({ unread: count() }).from(notices).where(and(eq(notices.accountId, accountId), isNull(notices.readAt)));
    return row!.unread;
  }

  /** Reads what was shown, up to the newest of it: one that came meanwhile stays unread (plan D12). */
  async read(accountId: string, lastId: string) {
    const [last] = UUID.test(lastId)
      ? await this.db.select({ createdAt: notices.createdAt }).from(notices).where(and(eq(notices.id, lastId), eq(notices.accountId, accountId)))
      : [];
    if (!last) throw new ApiError(403, 'P26');
    await this.db.update(notices).set({ readAt: this.clock.now() })
      .where(and(eq(notices.accountId, accountId), isNull(notices.readAt), lte(notices.createdAt, last.createdAt)));
    return {};
  }
}
