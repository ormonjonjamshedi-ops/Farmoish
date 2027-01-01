import { claimAnswerBy, claimQuantity, isClaimReason, REASON_MAX } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { orderClaimLines, orderLines } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { act, type Order, type Tx } from './act.js';
import { reasonFrom } from './reason.js';
import { firmMay, shopMay } from './rules.js';

/**
 * What an accepted return makes of the order, whether the firm accepts it or its days pass (005-AC22, AC23, AC25).
 * Everything back: «Возврат», goods and sum stay. A part: the rest is counted anew and both sides confirm again.
 */
export async function accepted(tx: Tx, order: Order, state: 'accepted' | 'late'): Promise<Partial<Order>> {
  const lines = await tx.select({ price: orderLines.price, quantity: orderLines.quantity, back: orderClaimLines.quantity })
    .from(orderLines).leftJoin(orderClaimLines, eq(orderClaimLines.lineId, orderLines.id))
    .where(eq(orderLines.orderId, order.id));
  const rest = lines.reduce((sum, l) => sum + l.price * (l.quantity - (l.back ?? 0)), 0);
  if (!rest) return { status: 'returned', claimState: state };
  return { status: 'accepted', claimState: state, total: rest, firmConfirmedAt: null, shopConfirmedAt: null };
}

/** The goods as they were named, whatever the order and the type they came in: the same return is the same (ADR-0014). */
function contentOf(body: unknown) {
  const list = field(body, 'lines');
  const lines = (Array.isArray(list) ? list : []).map((line) => [String(field(line, 'id')), String(field(line, 'quantity')), String(field(line, 'reason'))]);
  const comment = field(body, 'comment');
  return { lines: lines.sort(([a], [b]) => a!.localeCompare(b!)), comment: typeof comment === 'string' ? comment.trim() : '' };
}

/** The shop sends back goods of an accepted order (R-026). The prices are the order's own; none is taken from the request. */
@Injectable()
export class Claims {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  /** The goods of the request, each a line of this order, with a whole quantity and a reason (P75, P77, P76). */
  private async goods(tx: Tx, order: Order, body: unknown) {
    const list = field(body, 'lines');
    if (!Array.isArray(list) || !list.length) throw new ApiError(400, 'P75', { field: 'lines' });
    const ordered = new Map((await tx.select().from(orderLines).where(eq(orderLines.orderId, order.id))).map((l) => [l.id, l.quantity]));
    const named = list.map((item) => ({ lineId: String(field(item, 'id')), quantity: String(field(item, 'quantity') ?? ''), reason: field(item, 'reason') }));
    if (named.some(({ lineId }) => !ordered.has(lineId)) || new Set(named.map((n) => n.lineId)).size !== named.length) throw new ApiError(409, 'P52');
    const reasoned = named.map(({ reason, ...rest }) => {
      if (!isClaimReason(reason)) throw new ApiError(400, 'P77', { field: 'reason' });
      return { ...rest, reason };
    });
    return reasoned.map(({ lineId, quantity, reason }) => {
      const most = ordered.get(lineId)!;
      const whole = claimQuantity(quantity, most);
      if (whole === null) throw new ApiError(400, 'P76', { field: 'quantity', params: { count: String(most) } });
      return { orderId: order.id, lineId, quantity: whole, reason };
    });
  }

  claim(shopId: string, id: string, body: unknown) {
    return act(this.db, this.clock, {
      side: 'shop', accountId: shopId, id, body,
      allowed: (order, today) => shopMay(order, today).claim,
      next: async (order, today, tx) => {
        const goods = await this.goods(tx, order, body);
        const comment = reasonFrom(body, REASON_MAX, 'comment');
        await tx.insert(orderClaimLines).values(goods);
        const answerBy = claimAnswerBy(today);
        // A return is the shop's confirmation (005-AC14); the order is done only after the answer and new ones.
        return {
          change: { status: 'claimed', claimState: 'waiting', claimAnswerBy: answerBy, claimComment: comment, shopConfirmedAt: this.clock.now() },
          told: { code: 'P82', day: answerBy },
        };
      },
      record: { action: 'claim', content: contentOf(body) },
    });
  }

  accept(firmId: string, id: string, body: unknown) {
    return act(this.db, this.clock, {
      side: 'firm', accountId: firmId, id, body,
      allowed: (order, today) => firmMay(order, today).answer,
      next: async (order, _today, tx) => ({ change: await accepted(tx, order, 'accepted'), told: { code: 'P83' } }),
      record: { action: 'accept', content: '' },
    });
  }

  reject(firmId: string, id: string, body: unknown) {
    const typed = field(body, 'reason');
    return act(this.db, this.clock, {
      side: 'firm', accountId: firmId, id, body,
      allowed: (order, today) => firmMay(order, today).answer,
      next: () => {
        const reason = reasonFrom(body, REASON_MAX);
        return {
          change: { status: 'accepted', claimState: 'rejected', claimAnswerReason: reason, firmConfirmedAt: null, shopConfirmedAt: null },
          told: { code: 'P84', reason },
        };
      },
      record: { action: 'reject', content: typeof typed === 'string' ? typed.trim() : '' },
    });
  }
}
