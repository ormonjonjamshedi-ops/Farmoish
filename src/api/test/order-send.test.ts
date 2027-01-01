import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { basketLines, products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { ordersOf } from './order-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); o = await ordersOf(t); });

/** A box line of 2 and a piece line of 3. */
async function filled() {
  const box = await o.product({ name: 'Орд', code: 'A-1', boxPrice: 12000, piecesPerBox: 6, piecePrice: null });
  const piece = await o.product({ name: 'Равған', piecePrice: 1000 });
  await o.add(box.id, { unit: 'box', quantity: 2, seenPrice: 12000, seenPieces: 6 });
  t.clock.advance(1000);
  await o.add(piece.id, { quantity: 3 });
  return { box, piece };
}
const payments = async () => (await o.call('GET', `/baskets/${o.firm.id}`)).body.payments;
const hide = (id: string, hidden = true) => t.db.update(products).set({ hidden }).where(eq(products.id, id));

describe('sending an order', () => {
  it('[004-AC5] «ба карта» only when the firm has both a card and a number', async () => {
    await filled();
    expect(await payments()).toEqual(['cash', 'credit']);
    await o.withCard('1234567890123456', null);
    expect(await payments()).toEqual(['cash', 'credit']);
    await o.withCard(null, '+992900112233');
    expect(await payments()).toEqual(['cash', 'credit']);
    await o.withCard();
    expect(await payments()).toEqual(['cash', 'card', 'credit']);
    const basket = await o.call('GET', `/baskets/${o.firm.id}`);
    expect(JSON.stringify(basket.body)).not.toMatch(/1234567890123456|900112233/);
    expect(await o.send({ payment: 'card' })).toMatchObject({ status: 201 });
  });

  it("[004-AC6] one order at today's prices, its lines leave the basket", async () => {
    const { box, piece } = await filled();
    const res = await o.send({ payment: 'credit' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(String), number: expect.any(Number) });
    expect(String(res.body.number)).toMatch(/^[1-9]\d{5}$/);
    expect(await o.sentOrders()).toMatchObject([{ id: res.body.id, number: res.body.number, shopId: o.shop.account.id, firmId: o.firm.id, status: 'sent', payment: 'credit', total: 27000, version: 1, sentAt: t.clock.now() }]);
    expect(await o.sentLines()).toMatchObject([
      { productId: box.id, photoId: box.photoId, name: 'Орд', code: 'A-1', unit: 'box', piecesPerBox: 6, quantity: 2, price: 12000 },
      { productId: piece.id, photoId: piece.photoId, name: 'Равған', code: null, unit: 'piece', piecesPerBox: null, quantity: 3, price: 1000 },
    ]);
    expect(await o.stored()).toEqual([]);
  });

  it('[004-AC7] no payment, or a card taken away meanwhile, makes no order', async () => {
    await filled();
    for (const payment of [undefined, '', 'check']) expect(await o.send({ payment }), String(payment)).toMatchObject({ status: 400, body: { code: 'P49' } });
    await o.withCard();
    const seen = await o.seen();
    await o.withCard(null);
    expect(await o.send({ payment: 'card', seen })).toMatchObject({ status: 400, body: { code: 'P49' } });
    expect(await o.sentOrders()).toEqual([]);
    expect(await o.stored()).toHaveLength(2);
  });

  it('[004-AC8] a product that is gone stays in the basket', async () => {
    const { box } = await filled();
    await hide(box.id);
    expect(await o.send()).toMatchObject({ status: 201 });
    expect((await o.sentOrders())[0]!.total).toBe(3000);
    expect((await o.stored()).map((l) => l.productId)).toEqual([box.id]);
  });

  it('[004-AC9] a basket with only gone products makes no order', async () => {
    const one = await o.product();
    await o.add(one.id);
    await hide(one.id);
    expect(await o.send({ seen: [] })).toMatchObject({ status: 409, body: { code: 'P48' } });
    expect(await o.sentOrders()).toEqual([]);
  });

  it('[004-AC10] anything that differs from the screen makes no order', async () => {
    const { box, piece } = await filled();
    const differs = async (change: () => Promise<unknown>, what: string) => {
      const seen = await o.seen();
      await change();
      expect(await o.send({ seen }), what).toMatchObject({ status: 409, body: { code: 'P48' } });
    };
    await differs(() => t.db.update(products).set({ piecePrice: 1100 }).where(eq(products.id, piece.id)), 'price');
    await differs(() => t.db.update(products).set({ piecesPerBox: 5 }).where(eq(products.id, box.id)), 'pieces');
    await differs(() => t.db.update(basketLines).set({ quantity: 4 }).where(eq(basketLines.productId, piece.id)), 'quantity');
    await differs(() => hide(box.id), 'gone');
    await differs(() => hide(box.id, false), 'came back');
    await differs(async () => o.add((await o.product()).id), 'a new line');
    await differs(() => t.db.delete(basketLines).where(eq(basketLines.productId, piece.id)), 'a line less');
    const seen = await o.seen();
    for (const wrong of [undefined, 'x', [null], [...seen, ...seen]]) expect(await o.send({ seen: wrong })).toMatchObject({ status: 409, body: { code: 'P48' } });
    expect(await o.sentOrders()).toEqual([]);
  });

  it('[004-AC11] a wrong quantity on the screen makes no order', async () => {
    await filled();
    const [first, second] = await o.seen();
    for (const quantity of ['', 0, -1, 1.5, 10_001, 'ду']) {
      expect(await o.send({ seen: [{ ...first, quantity }, second] }), String(quantity)).toMatchObject({ status: 400, body: { code: 'P44' } });
    }
    expect(await o.sentOrders()).toEqual([]);
  });

  it('[004-AC12] one key is one order, also at the same moment', async () => {
    await filled();
    const key = randomUUID();
    const seen = await o.seen();
    const [a, b] = await Promise.all([o.send({ key, seen }), o.send({ key, seen })]);
    expect([a.status, b.status]).toEqual([201, 201]);
    expect(b.body).toEqual(a.body);
    expect(await o.send({ key, seen })).toMatchObject({ status: 201, body: a.body });
    expect(await o.sentOrders()).toHaveLength(1);
    expect(await o.sentLines()).toHaveLength(2);
    // Another key with the same, now gone, lines is a changed basket.
    expect(await o.send({ seen })).toMatchObject({ status: 409, body: { code: 'P48' } });
  });

  it('[004-AC13] a failure leaves the basket and makes no order', async () => {
    await filled();
    await t.db.execute(sql`alter table order_lines add constraint fail_for_test check (quantity < 3)`);
    try {
      expect(await o.send()).toMatchObject({ status: 500, body: { code: 'P28' } });
    } finally {
      await t.db.execute(sql`alter table order_lines drop constraint fail_for_test`);
    }
    expect(await o.sentOrders()).toEqual([]);
    expect(await o.stored()).toHaveLength(2);
  });
});
