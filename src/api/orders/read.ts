import { dushanbeDay, type Claim, type FirmOrder, type OrderLine, type OrderRow, type OrderStatus, type ShopOrder } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, getTableColumns } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { UUID } from '../admin/queries.js';
import type { Db } from '../db/database.js';
import { accounts, files, orderClaimLines, orderLines, orders } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { daysFor, firmMay, shopMay } from './rules.js';
import { settle } from './settle.js';

export type Side = 'shop' | 'firm';
const firms = alias(accounts, 'firm');
const shops = alias(accounts, 'shop');
const own = { shop: orders.shopId, firm: orders.firmId };

/** The goods of the накладной: after an accepted part of a return, what stays of them (005-AC27). */
function kept(status: OrderStatus, lines: OrderLine[], claim: Claim | null): OrderLine[] {
  if (status === 'returned' || (claim?.state !== 'accepted' && claim?.state !== 'late')) return lines;
  const back = new Map(claim.lines.map((l) => [l.id, l.quantity]));
  return lines.flatMap((line) => {
    const quantity = line.quantity - (back.get(line.id) ?? 0);
    return quantity > 0 ? [{ ...line, quantity, sum: line.price * quantity }] : [];
  });
}

/** Orders as their two sides see them. Every read looks only at the rows of the one who asks (004-AC59). */
@Injectable()
export class Orders {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  private rows(side: Side, accountId: string, id?: string) {
    return this.db.select({ order: getTableColumns(orders), firm: getTableColumns(firms), shop: getTableColumns(shops) })
      .from(orders)
      .innerJoin(firms, eq(firms.id, orders.firmId))
      .innerJoin(shops, eq(shops.id, orders.shopId))
      .where(and(eq(own[side], accountId), id ? eq(orders.id, id) : undefined))
      .orderBy(desc(orders.sentAt), desc(orders.id));
  }

  private row(side: Side, { order, firm, shop }: Awaited<ReturnType<Orders['rows']>>[number]): OrderRow {
    const { id, number, sentAt, total, status, deliveryDay } = order;
    return { id, number, name: (side === 'shop' ? firm : shop).name, sentAt: sentAt.toISOString(), total, status, deliveryDay };
  }

  async list(side: Side, accountId: string): Promise<{ items: OrderRow[] }> {
    await settle(this.db, this.clock, eq(own[side], accountId));
    return { items: (await this.rows(side, accountId)).map((row) => this.row(side, row)) };
  }

  /** The shop's return with its goods, worked out beside the lines as they were sent (ADR-0013). */
  private async claim(order: typeof orders.$inferSelect, lines: OrderLine[]): Promise<Claim | null> {
    if (!order.claimState) return null;
    const back = new Map((await this.db.select().from(orderClaimLines).where(eq(orderClaimLines.orderId, order.id))).map((l) => [l.lineId, l]));
    const claimed = lines.flatMap(({ id, photoId, name, unit, piecesPerBox, price }) => {
      const line = back.get(id);
      return line ? [{ id, photoId, name, unit, piecesPerBox, quantity: line.quantity, reason: line.reason, sum: price * line.quantity }] : [];
    });
    const total = claimed.reduce((sum, line) => sum + line.sum, 0);
    return {
      state: order.claimState, answerBy: order.claimAnswerBy!, comment: order.claimComment, answerReason: order.claimAnswerReason,
      total, rest: lines.reduce((sum, line) => sum + line.sum, 0) - total, lines: claimed,
    };
  }

  async one(side: 'shop', accountId: string, id: string): Promise<ShopOrder>;
  async one(side: 'firm', accountId: string, id: string): Promise<FirmOrder>;
  async one(side: Side, accountId: string, id: string): Promise<ShopOrder | FirmOrder> {
    if (UUID.test(id)) await settle(this.db, this.clock, and(eq(orders.id, id), eq(own[side], accountId))!);
    const [found] = UUID.test(id) ? await this.rows(side, accountId, id) : [];
    // An order that is not there reads like another's: neither is told apart.
    if (!found) throw new ApiError(403, 'P26');
    const { order, firm, shop } = found;
    const lines: OrderLine[] = (await this.db.select().from(orderLines).where(eq(orderLines.orderId, order.id)).orderBy(asc(orderLines.place)))
      .map(({ id, photoId, name, code, unit, piecesPerBox, quantity, price }) => ({ id, photoId, name, code, unit, piecesPerBox, quantity, price, sum: price * quantity }));
    const claim = await this.claim(order, lines);
    const base = { ...this.row(side, found), version: order.version, payment: order.payment, returnReason: order.returnReason, lines: kept(order.status, lines, claim), claim,
      confirmed: { firm: order.firmConfirmedAt !== null, shop: order.shopConfirmedAt !== null } };
    const today = dushanbeDay(this.clock.now());
    // Only these fields of the other account leave: never its card, number or block (004 Must NOT).
    const theFirm = { name: firm.name, phone: firm.phone };
    const theShop = { name: shop.name, phone: shop.phone, address: shop.address! };
    if (side === 'shop') return { ...base, firm: theFirm, shop: theShop, can: shopMay(order, today) };
    const [photo] = await this.db.select({ id: files.id }).from(files).where(and(eq(files.accountId, shop.id), eq(files.kind, 'photo')));
    return {
      ...base, firm: theFirm, shop: { ...theShop, lat: shop.lat!, lng: shop.lng!, photoId: photo?.id ?? null },
      can: firmMay(order, today), days: daysFor(order, today),
    };
  }
}
