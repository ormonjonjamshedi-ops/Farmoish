import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts } from '../db/schema.js';
import { givenFile } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';
import { ordersOf } from './order-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => {
  await t.reset();
  o = await ordersOf(t);
  firm = await t.signIn({ role: 'firm' });
  await t.db.update(accounts).set({ name: 'Орди Кӯҳистон' }).where(eq(accounts.id, firm.account.id));
  await t.db.update(accounts).set({ name: 'Мағозаи Наврӯз', address: 'Рӯдакӣ 12', lat: 38.56, lng: 68.79 }).where(eq(accounts.id, o.shop.account.id));
});

/** An order of the shop to the firm that can sign in here. */
async function sent(payment = 'cash', code = 'A-1') {
  const one = await o.product({ name: 'Орд', code, boxPrice: 12000, piecesPerBox: 6, piecePrice: null }, firm.account.id);
  await o.add(one.id, { unit: 'box', quantity: 2, seenPrice: 12000, seenPieces: 6 });
  const basket = await o.call('GET', `/baskets/${firm.account.id}`);
  const line = basket.body.lines[0];
  const res = await o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment, seen: [{ id: line.id, quantity: 2, price: 12000, pieces: 6 }] });
  return { ...res.body as { id: string; number: number }, photoId: one.photoId };
}
const get = (side: 'shop' | 'firm', path: string, cookie = side === 'shop' ? o.shop.cookie : firm.cookie) =>
  t.request('GET', `/api/${side}/orders${path}`, { cookie });

describe('reading orders', () => {
  it('[004-AC14] all data of the order, for both sides', async () => {
    const order = await sent('credit');
    const common = {
      id: order.id, number: order.number, sentAt: t.clock.now().toISOString(), total: 24000, status: 'sent', deliveryDay: null,
      version: 1, payment: 'credit', returnReason: null,
      lines: [{ id: expect.any(String), photoId: order.photoId, name: 'Орд', code: 'A-1', unit: 'box', piecesPerBox: 6, quantity: 2, price: 12000, sum: 24000 }],
    };
    expect((await get('shop', `/${order.id}`)).body).toMatchObject({ ...common, name: 'Орди Кӯҳистон', can: { change: true, cancel: true } });
    expect((await get('firm', `/${order.id}`)).body).toMatchObject({
      ...common, name: 'Мағозаи Наврӯз', can: { accept: true, day: false, return: true }, days: { first: '2027-01-01', last: '2027-01-08' },
    });
  });

  it("[004-AC15] the firm sees the shop's phone, place and photo, never its documents", async () => {
    const photo = await givenFile(t, o.shop.account.id, 'photo');
    await givenFile(t, o.shop.account.id, 'document');
    const order = await sent();
    const body = (await get('firm', `/${order.id}`)).body;
    expect(body.shop).toEqual({ name: 'Мағозаи Наврӯз', phone: o.shop.account.phone, address: 'Рӯдакӣ 12', lat: 38.56, lng: 68.79, photoId: photo.id });
    expect(body).not.toHaveProperty('documents');
  });

  it("[004-AC16] the shop sees the firm's name and phone, also when it is blocked", async () => {
    const order = await sent();
    await t.db.update(accounts).set({ status: 'blocked', blockReason: 'Қарз', cardNumber: '1234567890123456', contactApp: 'whatsapp', contactPhone: '+992911111111' })
      .where(eq(accounts.id, firm.account.id));
    const body = (await get('shop', `/${order.id}`)).body;
    expect(body.firm).toEqual({ name: 'Орди Кӯҳистон', phone: firm.account.phone });
    expect(JSON.stringify(body)).not.toMatch(/1234567890123456|911111111|Қарз/);
  });

  it('[004-AC19] own orders, newest first', async () => {
    const first = await sent();
    t.clock.advance(60_000);
    const second = await sent('cash', 'A-2');
    const row = (id: { id: string; number: number }, name: string) => ({ id: id.id, number: id.number, name, sentAt: expect.any(String), total: 24000, status: 'sent', deliveryDay: null });
    expect((await get('shop', '')).body).toEqual({ items: [row(second, 'Орди Кӯҳистон'), row(first, 'Орди Кӯҳистон')] });
    expect((await get('firm', '')).body).toEqual({ items: [row(second, 'Мағозаи Наврӯз'), row(first, 'Мағозаи Наврӯз')] });
  });

  it('[004-AC20] no orders is not an error', async () => {
    for (const side of ['shop', 'firm'] as const) expect(await get(side, '')).toMatchObject({ status: 200, body: { items: [] } });
  });

  it("[004-AC59] another's order, or one that is not there, is refused", async () => {
    const order = await sent();
    const otherShop = (await t.signIn({ role: 'shop' })).cookie;
    const otherFirm = (await t.signIn({ role: 'firm' })).cookie;
    const admin = (await t.signIn({ role: 'admin' })).cookie;
    for (const [side, cookie] of [['shop', otherShop], ['firm', otherFirm], ['shop', admin], ['firm', admin]] as const) {
      expect(await get(side, `/${order.id}`, cookie), side).toMatchObject({ status: 403, body: { code: 'P26' } });
    }
    for (const id of [randomUUID(), 'x']) expect(await get('shop', `/${id}`)).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect((await get('shop', '', otherShop)).body).toEqual({ items: [] });
  });
});
