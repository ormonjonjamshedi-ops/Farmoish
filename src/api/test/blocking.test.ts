import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, basketLines, orders } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { dealsOf, ordersOf } from './order-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
let admin: string;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => {
  await t.reset();
  t.clock.set('2027-01-01T08:00:00Z');
  o = await ordersOf(t);
  firm = await t.signIn({ role: 'firm' });
  admin = (await t.signIn({ role: 'admin' })).cookie;
});

async function line() {
  const product = await o.product({}, firm.account.id);
  await o.add(product.id);
  const [added] = (await o.call('GET', `/baskets/${firm.account.id}`)).body.lines;
  return { product, seen: [{ id: added.id as string, quantity: 1, price: 1000, pieces: null }] };
}
const send = (seen: object[]) => o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen });
async function sent() {
  const res = await send((await line()).seen);
  t.clock.advance(1000);
  return res.body as { id: string; number: number };
}
async function accepted() {
  const order = await sent();
  await t.request('POST', `/api/firm/orders/${order.id}/accept`, { cookie: firm.cookie, body: { version: 1, day: '2027-01-02' } });
  return order;
}
const block = (id: string, reason: unknown = 'Қарз дорад', cookie = admin) => t.request('POST', `/api/admin/accounts/${id}/block`, { cookie, body: { reason } });
const unblock = (id: string) => t.request('POST', `/api/admin/accounts/${id}/unblock`, { cookie: admin, body: {} });
const account = async (id: string) => (await t.db.select().from(accounts).where(eq(accounts.id, id)))[0]!;
const order = async (id: string) => (await t.db.select().from(orders).where(eq(orders.id, id)))[0]!;
const notices = async (cookie: string) => (await t.request('GET', '/api/notices', { cookie })).body.items;
const shop = (path: string) => o.call('GET', path);

describe('blocking', () => {
  it('[004-AC48] new orders are cancelled, accepted ones stay', async () => {
    const taken = await accepted();
    const fresh = await sent();
    expect(await block(firm.account.id, '  Қарз дорад ')).toMatchObject({ status: 201, body: {} });
    expect(await account(firm.account.id)).toMatchObject({ status: 'blocked', blockReason: 'Қарз дорад' });
    expect(await order(fresh.id)).toMatchObject({ status: 'cancelled', version: 2 });
    expect(await order(taken.id)).toMatchObject({ status: 'accepted', version: 2 });
    // A second press changes nothing.
    await block(firm.account.id, 'Дигар');
    expect((await account(firm.account.id)).blockReason).toBe('Қарз дорад');
  });

  it('[004-AC48] an order sent at the same moment is cancelled too', async () => {
    for (const target of [() => firm.account.id, () => o.shop.account.id]) {
      const { seen } = await line();
      const [res] = await Promise.all([send(seen), block(target())]);
      if (res.status === 201) expect((await order(res.body.id)).status).toBe('cancelled');
      expect((await t.db.select().from(orders).where(eq(orders.status, 'sent')))).toEqual([]);
      await unblock(target());
      await t.db.delete(basketLines);
    }
  });

  it('[004-AC49] no reason, no block; [004-AC36] 501 signs are too many', async () => {
    for (const reason of [null, '', '   ']) expect(await block(firm.account.id, reason)).toMatchObject({ status: 400, body: { code: 'P59' } });
    expect(await block(firm.account.id, 'а'.repeat(501))).toMatchObject({ status: 400, body: { code: 'P38', params: { max: '500' } } });
    expect((await account(firm.account.id)).status).toBe('approved');
    expect((await block(firm.account.id, 'а'.repeat(500))).status).toBe(201);
  });

  it('[004-AC48] only an approved firm or shop can be blocked', async () => {
    const pending = (await t.db.insert(accounts).values({ phone: '+992933333333', role: 'shop', status: 'pending', name: 'x', submittedAt: t.clock.now() }).returning())[0]!;
    const me = (await t.db.select().from(accounts).where(eq(accounts.role, 'admin')))[0]!;
    for (const id of [pending.id, me.id, randomUUID(), 'x']) {
      expect(await block(id)).toMatchObject({ status: 403, body: { code: 'P26' } });
    }
  });

  it('[004-AC50] the other side is told, without the reason', async () => {
    const fresh = await sent();
    await block(firm.account.id);
    expect((await notices(o.shop.cookie))[0]).toMatchObject({ code: 'P67', orderId: fresh.id });
    expect(JSON.stringify(await notices(o.shop.cookie))).not.toContain('Қарз');
    // The blocked side did not lose its own: it is not told about itself.
    expect((await notices(firm.cookie)).map((n: { code: string }) => n.code)).toEqual(['P61']);
  });

  it('[004-AC50] a blocked shop: the firm is told', async () => {
    await sent();
    await block(o.shop.account.id);
    expect((await notices(firm.cookie))[0]).toMatchObject({ code: 'P67' });
  });

  it('[004-AC53] a blocked firm is gone for shops, its lines are gone, no new order', async () => {
    const { seen, product } = await line();
    await t.db.update(accounts).set({ cardNumber: '1234567890123456', contactApp: 'whatsapp', contactPhone: '+992900000000' }).where(eq(accounts.id, firm.account.id));
    await block(firm.account.id);
    expect((await shop('/firms')).body.items.map((f: { id: string }) => f.id)).not.toContain(firm.account.id);
    expect(await shop(`/firms/${firm.account.id}`)).toMatchObject({ status: 404, body: { code: 'P40' } });
    const basket = (await shop(`/baskets/${firm.account.id}`)).body;
    expect(basket).toMatchObject({ lines: [{ id: seen[0]!.id, name: product.name, product: null }], total: 0, payments: [], firm: { logoId: null } });
    expect((await shop('/baskets')).body.items).toMatchObject([{ firm: { id: firm.account.id }, lines: 1, total: 0 }]);
    expect(await send(seen)).toMatchObject({ status: 409, body: { code: 'P48' } });
    expect(await o.add(product.id)).toMatchObject({ status: 409, body: { code: 'P41' } });
    expect(await t.db.select().from(orders)).toEqual([]);
  });

  it('[004-AC54] accepted orders go on for both sides', async () => {
    const one = await accepted();
    const two = await accepted();
    await block(firm.account.id);
    await block(o.shop.account.id);
    const moved = await t.request('POST', `/api/firm/orders/${one.id}/day`, { cookie: firm.cookie, body: { version: 2, day: '2027-01-03' } });
    expect(moved.status).toBe(201);
    expect((await t.request('POST', `/api/firm/orders/${one.id}/return`, { cookie: firm.cookie, body: { version: 3 } })).status).toBe(201);
    t.clock.set('2027-01-03T08:00:00Z');
    expect((await o.call('POST', `/orders/${two.id}/cancel`, { version: 2 })).status).toBe(201);
  });

  it('[004-AC55] unblocked: everything is back, cancelled orders stay cancelled', async () => {
    const fresh = await sent();
    const { product } = await line();
    await block(firm.account.id);
    expect(await unblock(firm.account.id)).toMatchObject({ status: 201, body: {} });
    expect(await account(firm.account.id)).toMatchObject({ status: 'approved', blockReason: null });
    expect((await shop(`/firms/${firm.account.id}`)).status).toBe(200);
    expect((await shop(`/baskets/${firm.account.id}`)).body.lines[0].product).toMatchObject({ id: product.id });
    expect((await order(fresh.id)).status).toBe('cancelled');
    await block(o.shop.account.id);
    await unblock(o.shop.account.id);
    expect((await shop('/firms')).status).toBe(200);
  });

  it('[004-AC56] the list of the blocked, with reasons', async () => {
    const list = async () => (await t.request('GET', '/api/admin/accounts?status=blocked', { cookie: admin })).body;
    expect(await list()).toEqual({ items: [] });
    await block(firm.account.id);
    expect((await list()).items).toMatchObject([{ id: firm.account.id, role: 'firm', blockReason: 'Қарз дорад' }]);
    const details = await t.request('GET', `/api/admin/accounts/${firm.account.id}`, { cookie: admin });
    expect(details.body).toMatchObject({ status: 'blocked', blockReason: 'Қарз дорад' });
    expect(JSON.stringify(details.body)).not.toMatch(/card|contactPhone/);
  });

  /** An accepted order of a signed-in shop and firm, with 2 of a product, and its line. */
  async function deal() {
    const d = await dealsOf(t);
    const id = await d.accepted([{ quantity: 2 }]);
    const [first] = (await d.get('shop', id)).lines as { id: string }[];
    return { d, id, goods: [{ id: first!.id, quantity: 1, reason: 'short' }] };
  }

  it('[005-AC36] a blocked shop and firm confirm, return and answer, and the three days run on', async () => {
    const one = await deal();
    await block(one.d.shop.account.id);
    await block(one.d.firm.account.id);
    expect((await one.d.by('firm', 'confirm', one.id)).status).toBe(201);
    expect((await one.d.by('shop', 'claim', one.id, { lines: one.goods })).status).toBe(201);
    expect((await one.d.by('firm', 'claim/reject', one.id)).status).toBe(201);
    expect((await one.d.by('shop', 'confirm', one.id)).status).toBe(201);
    expect((await one.d.by('firm', 'confirm', one.id)).status).toBe(201);
    const two = await deal();
    await block(two.d.firm.account.id);
    await two.d.by('shop', 'claim', two.id, { lines: two.goods });
    expect((await two.d.by('firm', 'claim/accept', two.id)).status).toBe(201);
    const three = await deal();
    await block(three.d.shop.account.id);
    await three.d.by('shop', 'claim', three.id, { lines: three.goods });
    t.clock.set('2027-01-04T19:00:00Z');
    expect(await three.d.get('shop', three.id)).toMatchObject({ status: 'accepted', claim: { state: 'late' } });
  });

  it('[005-AC37] blocking either side leaves a waiting return as it is', async () => {
    const one = await deal();
    await one.d.by('shop', 'claim', one.id, { lines: one.goods });
    const before = await order(one.id);
    await block(one.d.shop.account.id);
    await block(one.d.firm.account.id);
    expect(await order(one.id)).toEqual(before);
  });
});
