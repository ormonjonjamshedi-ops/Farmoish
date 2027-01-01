import { REASON_MAX } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, ne, or, sql } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { accounts, orders } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { notify } from '../notices/notices.js';
import { reasonFrom } from '../orders/reason.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { UUID } from './queries.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** «Маҳкам»: the admin shuts a firm or a shop out of new business and opens it again (R-045). */
@Injectable()
export class Blocking {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  /**
   * The account is held until the end, so a send that is under way finishes first and is cancelled with the rest.
   * «No key» lets an order being answered still point at the account.
   */
  private async held(tx: Tx, id: string) {
    const [account] = UUID.test(id)
      ? await tx.select({ id: accounts.id, status: accounts.status }).from(accounts).where(and(eq(accounts.id, id), ne(accounts.role, 'admin'))).for('no key update')
      : [];
    if (!account || (account.status !== 'approved' && account.status !== 'blocked')) throw new ApiError(403, 'P26');
    return account;
  }

  async block(id: string, body: unknown) {
    const reason = reasonFrom(body, REASON_MAX);
    if (!reason) throw new ApiError(400, 'P59', { field: 'reason' });
    await this.db.transaction(async (tx) => {
      if ((await this.held(tx, id)).status === 'blocked') return;
      await tx.update(accounts).set({ status: 'blocked', blockReason: reason }).where(eq(accounts.id, id));
      const cancelled = await tx.update(orders).set({ status: 'cancelled', version: sql`${orders.version} + 1` })
        .where(and(eq(orders.status, 'sent'), or(eq(orders.shopId, id), eq(orders.firmId, id))))
        .returning({ id: orders.id, shopId: orders.shopId, firmId: orders.firmId });
      // The other side hears that the order is gone, never why (004-AC50).
      const createdAt = this.clock.now();
      if (cancelled.length) {
        await notify(tx, ...cancelled.map((o) => ({ accountId: o.shopId === id ? o.firmId : o.shopId, orderId: o.id, code: 'P67' as const, createdAt })));
      }
    });
    return {};
  }

  async unblock(id: string) {
    await this.db.transaction(async (tx) => {
      if ((await this.held(tx, id)).status === 'blocked') await tx.update(accounts).set({ status: 'approved', blockReason: null }).where(eq(accounts.id, id));
    });
    return {};
  }
}
