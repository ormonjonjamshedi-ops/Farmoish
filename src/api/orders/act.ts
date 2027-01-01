import { createHash } from 'node:crypto';
import { dushanbeDay, type MessageKey } from '@farmoish/contracts';
import { and, count, eq, gt } from 'drizzle-orm';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { orderMoves, orders } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { notify } from '../notices/notices.js';
import type { Clock } from '../ports/clock.js';
import type { Side } from './read.js';
import { settle } from './settle.js';

export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type Order = typeof orders.$inferSelect;
/** What the other side is told about a move. */
export type Told = { code: MessageKey; day?: string; reason?: string | null };
export interface Move { change: Partial<Order>; told?: Told }
const own = { shop: orders.shopId, firm: orders.firmId };

export interface Action {
  side: Side; accountId: string; id: string; body: unknown;
  /** Whether the order may move now. */
  allowed: (order: Order, today: string) => boolean;
  /** What the order becomes, or null when nothing changes. */
  next: (order: Order, today: string, tx: Tx) => Move | null | Promise<Move | null>;
  /** Given for the moves of delivery and return: they are kept, so a repeat of one counts once (ADR-0014). */
  record?: { action: 'confirm' | 'claim' | 'accept' | 'reject'; content: unknown };
}

/** One move of an order's status. It names the version it saw and holds the order until the end (ADR-0010). */
export async function act(db: Db, clock: Clock, { side, accountId, id, body, allowed, next, record }: Action) {
  // Apart from the move itself: a move refused afterwards must not undo it.
  if (UUID.test(id)) await settle(db, clock, and(eq(orders.id, id), eq(own[side], accountId))!);
  await db.transaction(async (tx) => {
    const [order] = UUID.test(id)
      ? await tx.select().from(orders).where(and(eq(orders.id, id), eq(own[side], accountId))).for('update')
      : [];
    if (!order) throw new ApiError(403, 'P26');
    const today = dushanbeDay(clock.now());
    const seen = field(body, 'version');
    const content = record ? createHash('sha256').update(JSON.stringify(record.content)).digest('hex') : '';
    const known = typeof seen === 'number' && Number.isInteger(seen) && seen >= 1 && seen <= order.version ? seen : null;
    if (record && known !== null) {
      const [made] = await tx.select({ version: orderMoves.version }).from(orderMoves).where(and(
        eq(orderMoves.orderId, order.id), eq(orderMoves.side, side), eq(orderMoves.action, record.action),
        eq(orderMoves.seen, known), eq(orderMoves.content, content)));
      if (made) return;
    }
    let current = seen === order.version;
    // A confirmation of the other side since the page was opened changes nothing of what this one does (005-AC29).
    if (!current && record && known !== null) {
      const [row] = await tx.select({ confirmations: count() }).from(orderMoves).where(and(
        eq(orderMoves.orderId, order.id), gt(orderMoves.version, known),
        eq(orderMoves.side, side === 'shop' ? 'firm' : 'shop'), eq(orderMoves.action, 'confirm')));
      current = row!.confirmations === order.version - known;
    }
    if (!current || !allowed(order, today)) throw new ApiError(409, 'P52');
    const move = await next(order, today, tx);
    if (!move) return;
    const version = order.version + 1;
    await tx.update(orders).set({ ...move.change, version }).where(eq(orders.id, order.id));
    if (record) await tx.insert(orderMoves).values({ orderId: order.id, version, seen: seen as number, side, action: record.action, content, at: clock.now() });
    if (move.told) {
      const other = side === 'shop' ? order.firmId : order.shopId;
      await notify(tx, { accountId: other, orderId: order.id, ...move.told, createdAt: clock.now() });
    }
  });
  return {};
}
