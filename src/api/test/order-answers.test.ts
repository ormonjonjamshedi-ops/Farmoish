import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, orders } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { ordersOf } from './order-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); t.clock.set('2027-01-01T08:00:00Z'); o = await ordersOf(t); firm = await t.signIn({ role: 'firm' }); });

const DAY = 24 * 3600_000;
/** A new order of the shop to the firm; the clock stands at 1 January 2027, 13:00 in Dushanbe. */
async function sent() {
  const product = await o.product({}, firm.account.id);
  await o.add(product.id);
  const [line] = (await o.call('GET', `/baskets/${firm.account.id}`)).body.lines;
  const res = await o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [{ id: line.id, quantity: 1, price: 1000, pieces: null }] });
  return res.body.id as string;
}
const stored = async (id: string) => (await t.db.select().from(orders).where(eq(orders.id, id)))[0]!;
const version = async (id: string) => (await stored(id)).version;
const by = async (side: 'firm' | 'shop', action: string, id: string, body: object = {}) =>
  t.request('POST', `/api/${side}/orders/${id}/${action}`, { cookie: side === 'firm' ? firm.cookie : o.shop.cookie, body: { version: await version(id), ...body } });
const accept = (id: string, day = '2027-01-02', body: object = {}) => by('firm', 'accept', id, { day, ...body });
const move = (id: string, day: string) => by('firm', 'day', id, { day });
const giveBack = (id: string, reason?: string) => by('firm', 'return', id, { reason });
const cancel = (id: string, body: object = {}) => by('shop', 'cancel', id, body);
const get = async (side: 'firm' | 'shop', id: string) => (await t.request('GET', `/api/${side}/orders/${id}`, { cookie: side === 'firm' ? firm.cookie : o.shop.cookie })).body;
const p52 = { status: 409, body: { code: 'P52' } };
const p56 = { status: 400, body: { code: 'P56' } };

describe('answering an order', () => {
  it('[004-AC29] a new order is cancelled', async () => {
    const id = await sent();
    expect(await cancel(id)).toMatchObject({ status: 201, body: {} });
    expect(await stored(id)).toMatchObject({ status: 'cancelled', version: 2 });
  });

  it('[004-AC30] accepted with a day both sides see', async () => {
    const id = await sent();
    expect((await accept(id)).status).toBe(201);
    expect(await stored(id)).toMatchObject({ status: 'accepted', acceptedOn: '2027-01-01', deliveryDay: '2027-01-02', version: 2 });
    for (const side of ['firm', 'shop'] as const) expect(await get(side, id)).toMatchObject({ status: 'accepted', deliveryDay: '2027-01-02' });
  });

  it('[004-AC31] a day the calendar does not have is refused', async () => {
    t.clock.set('2027-02-25T08:00:00Z');
    // The sessions of 1 January are over by then.
    o = await ordersOf(t);
    firm = await t.signIn({ role: 'firm' });
    const id = await sent();
    expect(await accept(id, '2027-02-30')).toMatchObject(p56);
  });

  it('[004-AC31] no day, yesterday or the eighth day is refused, also around midnight in Dushanbe', async () => {
    const id = await sent();
    for (const day of ['', 'x', '2027-02-30', '2026-12-31', '2027-01-09']) expect(await accept(id, day), day).toMatchObject(p56);
    expect(await stored(id)).toMatchObject({ status: 'sent', deliveryDay: null, version: 1 });
    // 23:30 in Dushanbe is still 1 January; half an hour later it is 2 January.
    t.clock.set('2027-01-01T18:30:00Z');
    expect((await accept(id, '2027-01-08')).status).toBe(201);
    t.clock.set('2027-01-01T19:30:00Z');
    expect(await move(id, '2027-01-01')).toMatchObject(p56);
    expect(await move(id, '2027-01-09')).toMatchObject(p56);
    expect(await stored(id)).toMatchObject({ deliveryDay: '2027-01-08', version: 2 });
  });

  it('[004-AC33] another day, until the promised day ends', async () => {
    const id = await sent();
    await accept(id, '2027-01-03');
    t.clock.set('2027-01-03T18:00:00Z');
    expect((await get('firm', id)).days).toEqual({ first: '2027-01-03', last: '2027-01-08' });
    expect((await move(id, '2027-01-05')).status).toBe(201);
    expect(await get('shop', id)).toMatchObject({ deliveryDay: '2027-01-05' });
    expect(await stored(id)).toMatchObject({ acceptedOn: '2027-01-01', version: 3 });
    // The same day again changes nothing.
    expect((await move(id, '2027-01-05')).status).toBe(201);
    expect(await version(id)).toBe(3);
  });

  it('[004-AC34] after the promised day the day stays', async () => {
    const id = await sent();
    await accept(id);
    t.clock.advance(2 * DAY);
    expect(await get('firm', id)).toMatchObject({ can: { accept: false, day: false, return: true }, days: null });
    expect(await move(id, '2027-01-03')).toMatchObject(p52);
    expect((await stored(id)).deliveryDay).toBe('2027-01-02');
  });

  it('[004-AC35] returned when new or accepted, with or without a reason', async () => {
    const fresh = await sent();
    expect((await giveBack(fresh, '  Мол тамом шуд \u0000 ')).status).toBe(201);
    expect(await get('shop', fresh)).toMatchObject({ status: 'returned', returnReason: 'Мол тамом шуд' });
    const taken = await sent();
    await accept(taken);
    expect((await giveBack(taken, '   ')).status).toBe(201);
    expect(await get('firm', taken)).toMatchObject({ status: 'returned', returnReason: null });
  });

  it('[004-AC36] a reason of 500 signs passes, 501 do not', async () => {
    const id = await sent();
    expect(await giveBack(id, 'а'.repeat(501))).toMatchObject({ status: 400, body: { code: 'P38', params: { max: '500' } } });
    expect((await stored(id)).status).toBe('sent');
    expect((await giveBack(id, '🙂'.repeat(500))).status).toBe(201);
  });

  it('[004-AC37] an accepted order is cancelled after the promised day', async () => {
    const id = await sent();
    await accept(id);
    t.clock.set('2027-01-02T19:00:00Z');
    expect(await get('shop', id)).toMatchObject({ can: { change: false, cancel: true } });
    expect((await cancel(id)).status).toBe(201);
    expect((await stored(id)).status).toBe('cancelled');
  });

  it('[004-AC38] not on the promised day or before it', async () => {
    const id = await sent();
    await accept(id);
    t.clock.set('2027-01-02T18:00:00Z');
    expect(await get('shop', id)).toMatchObject({ can: { change: false, cancel: false } });
    expect(await cancel(id)).toMatchObject(p52);
    expect((await stored(id)).status).toBe('accepted');
  });

  it('[004-AC39] an old version, and two actions at the same moment', async () => {
    const id = await sent();
    for (const action of [() => accept(id, '2027-01-02', { version: 9 }), () => cancel(id, { version: undefined }), () => by('firm', 'return', id, { version: '1' })]) {
      expect(await action()).toMatchObject(p52);
    }
    const both = await Promise.all([accept(id, '2027-01-02', { version: 1 }), cancel(id, { version: 1 })]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await version(id)).toBe(2);
  });

  it('[004-AC40] nothing moves a cancelled or returned order', async () => {
    const cancelled = await sent();
    await cancel(cancelled);
    const returned = await sent();
    await giveBack(returned);
    for (const id of [cancelled, returned]) {
      const before = await stored(id);
      for (const action of [() => accept(id), () => move(id, '2027-01-03'), () => giveBack(id), () => cancel(id)]) expect(await action()).toMatchObject(p52);
      expect(await stored(id)).toEqual(before);
      expect(await get('firm', id)).toMatchObject({ can: { accept: false, day: false, return: false } });
      expect(await get('shop', id)).toMatchObject({ can: { change: false, cancel: false } });
    }
  });

  it('[004-AC41] a failure changes nothing', async () => {
    const id = await sent();
    await t.db.execute(sql`alter table orders add constraint fail_for_test check (version < 2)`);
    try {
      expect(await accept(id)).toMatchObject({ status: 500, body: { code: 'P28' } });
      expect(await cancel(id)).toMatchObject({ status: 500, body: { code: 'P28' } });
    } finally {
      await t.db.execute(sql`alter table orders drop constraint fail_for_test`);
    }
    expect(await stored(id)).toMatchObject({ status: 'sent', version: 1 });
  });

  it("[004-AC59] another's order is not answered", async () => {
    const id = await sent();
    const other = await t.signIn({ role: 'firm' });
    const res = await t.request('POST', `/api/firm/orders/${id}/accept`, { cookie: other.cookie, body: { version: 1, day: '2027-01-02' } });
    expect(res).toMatchObject({ status: 403, body: { code: 'P26' } });
    await t.db.update(accounts).set({ name: 'x' }).where(eq(accounts.id, other.account.id));
    expect((await stored(id)).status).toBe('sent');
  });
});
