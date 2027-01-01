import { randomUUID } from 'node:crypto';
import { dushanbeDay, type BasketLine } from '@farmoish/contracts';
import { asc, eq } from 'drizzle-orm';
import { accounts, notices, orderLines, orders } from '../db/schema.js';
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

/**
 * A shop and a firm that are both signed in, and the way of one order between them from sending on.
 * The clock of the tests stands at 1 January 2027, 13:00 in Dushanbe.
 */
export async function dealsOf(t: TestApp) {
  const o = await ordersOf(t);
  const firm = await t.signIn({ role: 'firm' });
  const cookies = { shop: o.shop.cookie, firm: firm.cookie };
  const accountsOf = { shop: o.shop.account.id, firm: firm.account.id };
  type Who = keyof typeof cookies;

  /** A new order with a line of each item. */
  const sent = async (items: { price?: number; quantity?: number }[] = [{}]) => {
    for (const { price = 1000, quantity = 1 } of items) {
      const product = await o.product({ piecePrice: price }, firm.account.id);
      await o.add(product.id, { quantity, seenPrice: price });
      // So the lines stand in the order they were added in.
      t.clock.advance(1);
    }
    const basket = await o.call('GET', `/baskets/${firm.account.id}`);
    const seen = (basket.body.lines as BasketLine[]).map((l) => ({ id: l.id, quantity: l.quantity, price: l.product!.price, pieces: l.product!.piecesPerBox }));
    return (await o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen })).body.id as string;
  };
  const stored = async (id: string) => (await t.db.select().from(orders).where(eq(orders.id, id)))[0]!;
  /** An action on the order, naming the version it has now unless the body says another. */
  const by = async (side: Who, path: string, id: string, body: object = {}) =>
    t.request('POST', `/api/${side}/orders/${id}/${path}`, { cookie: cookies[side], body: { version: (await stored(id)).version, ...body } });
  const get = async (side: Who, id: string) => (await t.request('GET', `/api/${side}/orders/${id}`, { cookie: cookies[side] })).body;
  const list = async (side: Who) => (await t.request('GET', `/api/${side}/orders`, { cookie: cookies[side] })).body.items;
  /** What the side was told after the order was accepted, oldest first. */
  const told = async (side: Who) => (await t.db.select().from(notices).where(eq(notices.accountId, accountsOf[side])).orderBy(asc(notices.createdAt), asc(notices.id)))
    .filter((n) => !['P61', 'P64'].includes(n.code));
  const accepted = async (items?: Parameters<typeof sent>[0]) => {
    const id = await sent(items);
    // The day after today in Dushanbe.
    await by('firm', 'accept', id, { day: dushanbeDay(new Date(t.clock.now().getTime() + 24 * 3600_000)) });
    return id;
  };
  /** One order in each status in which there is nothing to confirm or to return. */
  const idle = async () => {
    const fresh = await sent();
    const done = await accepted();
    await by('firm', 'confirm', done);
    await by('shop', 'confirm', done);
    const returned = await accepted();
    await by('firm', 'return', returned);
    const cancelled = await sent();
    await by('shop', 'cancel', cancelled);
    return { fresh, done, returned, cancelled };
  };
  return { ...o, firm, cookies, sent, accepted, idle, stored, by, get, list, told };
}
