import { randomUUID } from 'node:crypto';
import type { BasketLine } from '@farmoish/contracts';
import { eq } from 'drizzle-orm';
import { accounts, orderLines, orders } from '../db/schema.js';
import { basketOf } from './basket-kit.js';
import type { TestApp } from './harness.js';

/** A basket of one shop with one firm, and what the basket page sends when «Фиристодан» is pressed. */
export async function ordersOf(t: TestApp) {
  const b = await basketOf(t);
  /** What the screen shows of the lines that count. */
  const seen = async () => {
    const basket = await b.call('GET', `/baskets/${b.firm.id}`);
    return (basket.body.lines as BasketLine[]).filter((l) => l.product)
      .map((l) => ({ id: l.id, quantity: l.quantity, price: l.product!.price, pieces: l.product!.piecesPerBox }));
  };
  const send = async (change: Record<string, unknown> = {}, cookie = b.shop.cookie) =>
    b.call('POST', '/orders', { key: randomUUID(), firmId: b.firm.id, payment: 'cash', seen: await seen(), ...change }, cookie);
  const withCard = (card: string | null = '1234567890123456', phone: string | null = '+992900112233') =>
    t.db.update(accounts).set({ cardNumber: card, contactApp: phone ? 'whatsapp' : null, contactPhone: phone }).where(eq(accounts.id, b.firm.id));
  const sentOrders = () => t.db.select().from(orders).orderBy(orders.sentAt);
  const sentLines = () => t.db.select().from(orderLines).orderBy(orderLines.place);
  return { ...b, seen, send, withCard, sentOrders, sentLines };
}
