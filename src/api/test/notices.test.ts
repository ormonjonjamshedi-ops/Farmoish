import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { ordersOf } from './order-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => {
  await t.reset();
  t.clock.set('2027-01-01T08:00:00Z');
  o = await ordersOf(t);
  firm = await t.signIn({ role: 'firm' });
  await t.db.update(accounts).set({ name: 'Фирмаи А' }).where(eq(accounts.id, firm.account.id));
  await t.db.update(accounts).set({ name: 'Мағозаи Б' }).where(eq(accounts.id, o.shop.account.id));
});

async function sent() {
  const product = await o.product({}, firm.account.id);
  await o.add(product.id);
  const [line] = (await o.call('GET', `/baskets/${firm.account.id}`)).body.lines;
  const res = await o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [{ id: line.id, quantity: 1, price: 1000, pieces: null }] });
  t.clock.advance(1000);
  return { ...(res.body as { id: string; number: number }), lineId: line.id as string, productId: product.id };
}
const cookie = (side: 'firm' | 'shop') => (side === 'firm' ? firm.cookie : o.shop.cookie);
const act = async (side: 'firm' | 'shop', method: string, path: string, body: object) => {
  const res = await t.request(method, `/api/${side}/orders/${path}`, { cookie: cookie(side), body });
  expect(res.status, path).toBeLessThan(300);
  t.clock.advance(1000);
};
const list = async (side: 'firm' | 'shop') => (await t.request('GET', '/api/notices', { cookie: cookie(side) })).body.items;
const unread = async (side: 'firm' | 'shop') => (await t.request('GET', '/api/me/state', { cookie: cookie(side) })).body.unread;
const read = (side: 'firm' | 'shop', lastId: string) => t.request('POST', '/api/notices/read', { cookie: cookie(side), body: { lastId } });
const notice = (code: string, order: { id: string; number: number }, name: string, more: object = {}) =>
  ({ id: expect.any(String), code, orderId: order.id, number: order.number, name, createdAt: expect.any(String), read: false, ...more });

describe('notifications', () => {
  it('[004-AC42] the firm hears of an order sent, changed and cancelled', async () => {
    const order = await sent();
    await act('shop', 'PUT', order.id, { version: 1, payment: 'credit', seen: [{ id: (await o.sentLines())[0]!.id, quantity: 2, price: 1000, pieces: null }], gone: [] });
    await act('shop', 'POST', `${order.id}/cancel`, { version: 2 });
    expect(await list('firm')).toEqual(['P63', 'P62', 'P61'].map((code) => notice(code, order, 'Мағозаи Б')));
    expect(await list('shop')).toEqual([]);
  });

  it('[004-AC42] a change that changes nothing tells nobody', async () => {
    const order = await sent();
    await act('shop', 'PUT', order.id, { version: 1, payment: 'cash', seen: [{ id: (await o.sentLines())[0]!.id, quantity: 1, price: 1000, pieces: null }], gone: [] });
    expect(await list('firm')).toHaveLength(1);
    await t.db.update(products).set({ hidden: true }).where(eq(products.id, order.productId));
  });

  it('[004-AC43] the shop hears of acceptance, another day and a return', async () => {
    const order = await sent();
    await act('firm', 'POST', `${order.id}/accept`, { version: 1, day: '2027-01-02' });
    await act('firm', 'POST', `${order.id}/day`, { version: 2, day: '2027-01-02' });
    await act('firm', 'POST', `${order.id}/day`, { version: 2, day: '2027-01-04' });
    await act('firm', 'POST', `${order.id}/return`, { version: 3, reason: 'Мол нест' });
    const other = await sent();
    await act('firm', 'POST', `${other.id}/return`, { version: 1 });
    expect(await list('shop')).toEqual([
      notice('P66', other, 'Фирмаи А'),
      notice('P66', order, 'Фирмаи А', { reason: 'Мол нест' }),
      notice('P65', order, 'Фирмаи А', { day: '2027-01-04' }),
      notice('P64', order, 'Фирмаи А', { day: '2027-01-02' }),
    ]);
  });

  it('[004-AC44] the number of unread, and [004-AC45] read up to the newest shown', async () => {
    const first = await sent();
    const second = await sent();
    expect(await unread('firm')).toBe(2);
    expect(await unread('shop')).toBe(0);
    const shown = await list('firm');
    expect(shown.map((n: { orderId: string }) => n.orderId)).toEqual([second.id, first.id]);
    await sent();
    expect(await read('firm', shown[0].id)).toMatchObject({ status: 201, body: {} });
    expect((await list('firm')).map((n: { read: boolean }) => n.read)).toEqual([false, true, true]);
    expect(await unread('firm')).toBe(1);
  });

  it("[004-AC59] another's notification is not marked", async () => {
    await sent();
    const [mine] = await list('firm');
    expect(await read('shop', mine.id)).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect(await read('firm', 'x')).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect(await unread('firm')).toBe(1);
  });

  it('[004-AC47] none is not an error', async () => {
    expect(await list('shop')).toEqual([]);
    expect((await t.request('GET', '/api/me/state', { cookie: o.shop.cookie })).body).toEqual({ unread: 0, blockReason: null });
  });

  it('[004-AC42] an order that could not be saved tells nobody', async () => {
    const product = await o.product({}, firm.account.id);
    await o.add(product.id);
    const res = await o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [] });
    expect(res.status).toBe(409);
    expect(await list('firm')).toEqual([]);
  });
});
