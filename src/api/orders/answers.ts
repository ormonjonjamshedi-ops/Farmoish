import { dushanbeDay, isDay, REASON_MAX, type MessageKey } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { orders } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { notify } from '../notices/notices.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { reasonFrom } from './reason.js';
import type { Side } from './read.js';
import { daysFor, firmMay, shopMay } from './rules.js';

type Order = typeof orders.$inferSelect;
/** What the other side is told about a move. */
type Told = { code: MessageKey; day?: string; reason?: string | null };
const own = { shop: orders.shopId, firm: orders.firmId };

/** Every move of an order's status. Each names the version it saw and holds the order until the end (ADR-0010). */
@Injectable()
export class Answers {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  /** `allowed` says whether the order may move now; `next` what it becomes, or null when nothing changes. */
  private async act(
    side: Side, accountId: string, id: string, body: unknown,
    allowed: (order: Order, today: string) => boolean,
    next: (order: Order, today: string) => { change: Partial<Order>; told: Told } | null,
  ) {
    await this.db.transaction(async (tx) => {
      const [order] = UUID.test(id)
        ? await tx.select().from(orders).where(and(eq(orders.id, id), eq(own[side], accountId))).for('update')
        : [];
      if (!order) throw new ApiError(403, 'P26');
      const today = dushanbeDay(this.clock.now());
      if (field(body, 'version') !== order.version || !allowed(order, today)) throw new ApiError(409, 'P52');
      const move = next(order, today);
      if (!move) return;
      await tx.update(orders).set({ ...move.change, version: order.version + 1 }).where(eq(orders.id, order.id));
      const other = side === 'shop' ? order.firmId : order.shopId;
      await notify(tx, { accountId: other, orderId: order.id, ...move.told, createdAt: this.clock.now() });
    });
    return {};
  }

  /** The day the firm named, if it is one of those it may name now (P56). */
  private dayFrom(body: unknown, order: Order, today: string) {
    const day = field(body, 'day');
    const days = daysFor(order, today)!;
    if (typeof day !== 'string' || !isDay(day) || day < days.first || day > days.last) throw new ApiError(400, 'P56', { field: 'day' });
    return day;
  }

  accept(firmId: string, id: string, body: unknown) {
    return this.act('firm', firmId, id, body, (order, today) => firmMay(order, today).accept,
      (order, today) => {
        const day = this.dayFrom(body, order, today);
        return { change: { status: 'accepted', acceptedOn: today, deliveryDay: day }, told: { code: 'P64', day } };
      });
  }

  day(firmId: string, id: string, body: unknown) {
    return this.act('firm', firmId, id, body, (order, today) => firmMay(order, today).day, (order, today) => {
      const day = this.dayFrom(body, order, today);
      return day === order.deliveryDay ? null : { change: { deliveryDay: day }, told: { code: 'P65', day } };
    });
  }

  giveBack(firmId: string, id: string, body: unknown) {
    // The reason is read once the order is known to be the firm's own: another's is P26 whatever was sent (004-AC59).
    return this.act('firm', firmId, id, body, (order, today) => firmMay(order, today).return, () => {
      const reason = reasonFrom(body, REASON_MAX);
      return { change: { status: 'returned', returnReason: reason }, told: { code: 'P66', reason } };
    });
  }

  cancel(shopId: string, id: string, body: unknown) {
    return this.act('shop', shopId, id, body, (order, today) => shopMay(order, today).cancel,
      () => ({ change: { status: 'cancelled' }, told: { code: 'P63' } }));
  }
}
