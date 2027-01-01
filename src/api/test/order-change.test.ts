import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, orders, products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { ordersOf } from './order-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); o = await ordersOf(t); });

/** A sent order: 2 boxes of one product at 120 with 6 pieces, 3 pieces of another at 10. */
async function sent(payment = 'cash') {
  const box = await o.product({ name: 'Орд', boxPrice: 12000, piecesPerBox: 6, piecePrice: null });
  const piece = await o.product({ name: 'Равған', piecePrice: 1000 });
  await o.add(box.id, { unit: 'box', quantity: 2, seenPrice: 12000, seenPieces: 6 });
  t.clock.advance(1000);
  await o.add(piece.id, { quantity: 3 });
  if (payment === 'card') await o.withCard();
  const { id } = (await o.send({ payment })).body as { id: string };
  return { id, box, piece };
}
const draft = (id: string) => o.call('GET', `/orders/${id}/draft`);
/** What the change page sends: the lines as shown, and the ones shown as gone. */
async function form(id: string) {
  const { body } = await draft(id);
  type Line = { id: string; quantity: number; now: { price: number; piecesPerBox: number | null } | null };
  const lines = body.lines as Line[];
  return {
    version: body.version as number, payment: body.payment as string,
    seen: lines.filter((l) => l.now).map((l) => ({ id: l.id, quantity: l.quantity, price: l.now!.price, pieces: l.now!.piecesPerBox })),
    gone: lines.filter((l) => !l.now).map((l) => l.id),
  };
}
const save = (id: string, body: object) => o.call('PUT', `/orders/${id}`, body);
const stored = async (id: string) => (await t.db.select().from(orders).where(eq(orders.id, id)))[0]!;
const lines = async () => (await o.sentLines()).map((l) => [l.name, l.quantity, l.price]);
const price = (id: string, change: Partial<typeof products.$inferInsert>) => t.db.update(products).set(change).where(eq(products.id, id));
const unchanged = async (id: string) => {
  expect(await stored(id)).toMatchObject({ version: 1, total: 27000 });
  expect(await lines()).toEqual([['Орд', 2, 12000], ['Равған', 3, 1000]]);
};

describe('changing a new order', () => {
  it("[004-AC21] the draft shows today's price and names what was different", async () => {
    const s = await sent();
    await price(s.box.id, { boxPrice: 13000, piecesPerBox: 5 });
    expect((await draft(s.id)).body).toMatchObject({
      version: 1, payment: 'cash', payments: ['cash', 'credit'],
      lines: [
        { name: 'Орд', unit: 'box', quantity: 2, now: { price: 13000, piecesPerBox: 5 }, oldPrice: 12000, oldPieces: 6 },
        { name: 'Равған', unit: 'piece', quantity: 3, now: { price: 1000, piecesPerBox: null } },
      ],
    });
  });

  it("[004-AC22] the same order with new quantities, lines and payment, at today's prices", async () => {
    const s = await sent();
    const before = await stored(s.id);
    await price(s.piece.id, { piecePrice: 1100, name: 'Равғани нав' });
    const f = await form(s.id);
    t.clock.advance(3600_000);
    expect(await save(s.id, { ...f, payment: 'credit', seen: [{ ...f.seen[1]!, quantity: 5 }] })).toMatchObject({ status: 200, body: { changed: true } });
    expect(await stored(s.id)).toMatchObject({ number: before.number, sentAt: before.sentAt, payment: 'credit', total: 5500, version: 2 });
    expect(await lines()).toEqual([['Равғани нав', 5, 1100]]);
  });

  it('[004-AC23] a product that is gone leaves the order, also without another change', async () => {
    const s = await sent();
    await price(s.box.id, { hidden: true });
    expect((await draft(s.id)).body.lines[0]).toMatchObject({ name: 'Орд', now: null });
    expect(await save(s.id, await form(s.id))).toMatchObject({ status: 200, body: { changed: true } });
    expect(await lines()).toEqual([['Равған', 3, 1000]]);
    expect(await stored(s.id)).toMatchObject({ total: 3000, version: 2 });
  });

  it('[004-AC24] nothing changed: nothing is written, the sent price stays', async () => {
    const s = await sent();
    await price(s.box.id, { boxPrice: 13000 });
    expect(await save(s.id, await form(s.id))).toMatchObject({ status: 200, body: { changed: false } });
    await unchanged(s.id);
  });

  it('[004-AC25] no product left is refused', async () => {
    const s = await sent();
    const f = await form(s.id);
    expect(await save(s.id, { ...f, seen: [] })).toMatchObject({ status: 400, body: { code: 'P54' } });
    await unchanged(s.id);
  });

  it('[004-AC26] a wrong quantity is refused', async () => {
    const s = await sent();
    const f = await form(s.id);
    for (const quantity of ['', 0, 1.5, 10_001]) {
      expect(await save(s.id, { ...f, seen: [{ ...f.seen[0]!, quantity }, f.seen[1]] }), String(quantity)).toMatchObject({ status: 400, body: { code: 'P44' } });
    }
    await unchanged(s.id);
  });

  it('[004-AC27] a price, a number of pieces or a product changed while the page was open', async () => {
    const s = await sent();
    const differs = async (change: () => Promise<unknown>, what: string) => {
      const f = await form(s.id);
      await change();
      expect(await save(s.id, f), what).toMatchObject({ status: 409, body: { code: 'P53' } });
    };
    await differs(() => price(s.piece.id, { piecePrice: 1100 }), 'price');
    await differs(() => price(s.box.id, { piecesPerBox: 5 }), 'pieces');
    await differs(() => price(s.box.id, { hidden: true }), 'gone');
    await differs(() => price(s.box.id, { hidden: false }), 'came back');
    const f = await form(s.id);
    for (const wrong of [{ seen: [{ ...f.seen[0]!, id: randomUUID() }] }, { seen: 'x' }, { gone: [f.seen[0]!.id] }]) {
      expect(await save(s.id, { ...f, ...wrong })).toMatchObject({ status: 409, body: { code: 'P53' } });
    }
    await unchanged(s.id);
  });

  it('[004-AC28] «ба карта» without a card any more needs another payment', async () => {
    const s = await sent('card');
    const f = await form(s.id);
    await o.withCard(null);
    expect(await save(s.id, f)).toMatchObject({ status: 400, body: { code: 'P49' } });
    expect((await draft(s.id)).body.payments).toEqual(['cash', 'credit']);
    expect(await stored(s.id)).toMatchObject({ version: 1, payment: 'card' });
    expect(await save(s.id, { ...f, payment: 'cash' })).toMatchObject({ status: 200, body: { changed: true } });
  });

  it('[004-AC39] an order that moved on is not changed', async () => {
    const s = await sent();
    const f = await form(s.id);
    expect(await save(s.id, { ...f, version: 9, payment: 'credit' })).toMatchObject({ status: 409, body: { code: 'P52' } });
    await t.db.update(orders).set({ status: 'accepted' }).where(eq(orders.id, s.id));
    expect(await save(s.id, { ...f, payment: 'credit' })).toMatchObject({ status: 409, body: { code: 'P52' } });
    expect(await draft(s.id)).toMatchObject({ status: 409, body: { code: 'P52' } });
  });

  it("[004-AC59] another shop's order is not changed", async () => {
    const s = await sent();
    const f = await form(s.id);
    const other = (await t.signIn({ role: 'shop' })).cookie;
    expect(await o.call('GET', `/orders/${s.id}/draft`, undefined, other)).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect(await o.call('PUT', `/orders/${s.id}`, { ...f, payment: 'credit' }, other)).toMatchObject({ status: 403, body: { code: 'P26' } });
    await t.db.update(accounts).set({ name: 'x' }).where(eq(accounts.id, o.shop.account.id));
    await unchanged(s.id);
  });
});
