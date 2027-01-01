import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, files, loginAttempts, notices, orderClaimLines, orderMoves, orders, phoneCodes, sessions, tickets } from '../db/schema.js';
import { saveAdmin } from '../auth/admin-account.js';
import { cookieOf, listRoutes, startApp, type TestApp } from './harness.js';
import { basketOf } from './basket-kit.js';
import { givenFile } from './fixtures.js';
import { dealsOf, ordersOf } from './order-kit.js';
import { addProduct, editProduct } from './product-kit.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const FIRM = '900112233';
const ADMIN = '911000001';
const ADMIN_PASSWORD = 'admin-password-1';
const post = (path: string, body: object, cookie?: string) => t.request('POST', `/api${path}`, { body, cookie });
const lastSms = () => t.sms.sent.at(-1)!.text;
const code = () => lastSms().match(/\d{6}/)![0];
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('Must NOT', () => {
  it('[001-AC31] [001-AC58] no password or code in a log line, an API answer or the database, over the whole path of a firm', async () => {
    const answers: string[] = [];
    const secrets = [ADMIN_PASSWORD];
    const call = async (path: string, body: object, cookie?: string) => {
      const reply = await post(path, body, cookie);
      answers.push(JSON.stringify(reply.body));
      return reply;
    };
    await saveAdmin(t.db, { phone: `+992${ADMIN}`, password: ADMIN_PASSWORD, now: t.clock.now() });

    await call('/codes', { purpose: 'register', phone: FIRM, lang: 'tg' });
    secrets.push(code());
    const form = await call('/register/verify', { phone: FIRM, code: code() });
    await call('/register/firm', { name: 'Орди Суғд', lang: 'tg' }, cookieOf(form, 'register_ticket'));

    const first = await call('/auth/login', { phone: ADMIN, password: ADMIN_PASSWORD });
    secrets.push(code());
    const admin = cookieOf(await call('/auth/login/code', { code: code() }, cookieOf(first, 'login_ticket')), 'sid')!;
    const id = (await t.request('GET', '/api/admin/accounts?status=pending', { cookie: admin })).body.items[0].id as string;
    await call(`/admin/accounts/${id}/approve`, { size: 'large' }, admin);
    const fromSms = () => lastSms().match(/Парол: (\S+)\./)![1]!;
    secrets.push(fromSms());
    await call(`/admin/accounts/${id}/resend`, {}, admin);
    secrets.push(fromSms());
    for (const path of ['?status=approved', `/${id}`]) answers.push(JSON.stringify((await t.request('GET', `/api/admin/accounts${path}`, { cookie: admin })).body));

    const session = cookieOf(await call('/auth/login', { phone: FIRM, password: fromSms() }), 'sid')!;
    secrets.push('own-password-1', 'new-password-2', 'wrong-password-3');
    await call('/auth/password', { password: 'own-password-1', repeat: 'own-password-1' }, session);
    answers.push(JSON.stringify((await t.request('GET', '/api/me', { cookie: session })).body));
    await call('/auth/login', { phone: FIRM, password: 'wrong-password-3' });
    await call('/codes', { purpose: 'reset', phone: FIRM, lang: 'tg' });
    await settle();
    secrets.push(code());
    const reset = await call('/auth/reset/verify', { phone: FIRM, code: code() });
    expect((await call('/auth/reset', { password: 'new-password-2', repeat: 'new-password-2' }, cookieOf(reset, 'reset_ticket'))).status).toBe(201);

    const rows = await Promise.all([accounts, files, phoneCodes, loginAttempts, tickets, sessions].map((table) => t.db.select().from(table)));
    expect(t.logs.length).toBeGreaterThan(10);
    expect(new Set(secrets).size).toBeGreaterThanOrEqual(8);
    for (const secret of secrets) {
      expect(t.logs.join('\n')).not.toContain(secret);
      expect(answers.join('\n')).not.toContain(secret);
      // Six digits can turn up inside a hash or an id by chance; a password cannot.
      if (!/^\d{6}$/.test(secret)) expect(JSON.stringify(rows)).not.toContain(secret);
    }
    expect(answers.join('\n')).not.toMatch(/argon2|passwordHash|codeHmac|tokenHash/);
  });

  it('[002-AC33] [002-AC15] no answer to a visitor, a shop or another firm tells anything about a firm’s products', async () => {
    const firm = await t.signIn({ role: 'firm' });
    const { id } = (await addProduct(t, firm.cookie, { name: 'Чойи махфӣ', code: '4600', description: 'Навъи махфӣ' })).body;
    const { photoId } = (await t.request('GET', `/api/products/${id}`, { cookie: firm.cookie })).body;
    const other = (await t.signIn({ role: 'firm' })).cookie;
    const shop = (await t.signIn({ role: 'shop' })).cookie;
    const answers: string[] = [];
    for (const cookie of [undefined, shop, other]) {
      for (const path of ['/products', '/products?q=4600', '/products/by-code?code=4600', `/products/${id}`, `/files/${photoId}`, `/files/${photoId}?size=small`, `/admin/accounts/${firm.account.id}`, `/admin/accounts/${firm.account.id}/products`]) {
        answers.push(JSON.stringify((await t.request('GET', `/api${path}`, { cookie })).body));
      }
      answers.push(JSON.stringify((await t.request('PUT', `/api/products/${id}/hidden`, { cookie, body: { hidden: true } })).body));
      answers.push(JSON.stringify((await t.request('DELETE', `/api/products/${id}`, { cookie })).body));
    }
    answers.push(JSON.stringify((await editProduct(t, other, id, { code: '4600' })).body));
    // The same code in another firm is no P29: that would tell that somebody has it.
    const same = await addProduct(t, other, { name: 'Чойи ман', code: '4600' });
    expect(same.status).toBe(201);
    answers.push(JSON.stringify(same.body));
    for (const secret of ['махфӣ', id, photoId]) expect(answers.join('\n')).not.toContain(secret);
    expect((await t.request('GET', `/api/products/${id}`, { cookie: firm.cookie })).body).toMatchObject({ name: 'Чойи махфӣ', hidden: false });
  });

  it('[003-AC32] [003-AC33] nobody but the shop itself gets a firm list, a price or a basket, on any shop route', async () => {
    const { firm, product, add, stored } = await basketOf(t);
    const { id } = await product({ name: 'Чойи махфӣ' });
    await add(id);
    const [line] = await stored();
    const routes = listRoutes(t.app).filter((route) => route.shopOnly);
    expect(routes.length).toBeGreaterThanOrEqual(9);
    const cookies = [undefined, (await t.signIn({ role: 'firm' })).cookie, (await t.signIn({ role: 'admin' })).cookie];
    for (const route of routes) {
      const own = route.path.includes('/lines/') ? line!.id : route.path.includes('/products/') ? id : firm.id;
      const path = route.path.replace(/:\w+/g, own);
      for (const cookie of cookies) {
        const reply = await t.request(route.method as 'GET', path, { cookie, body: route.method === 'GET' ? undefined : { quantity: 9 } });
        expect([401, 403], `${route.method} ${path}`).toContain(reply.status);
        expect(reply.body.code).toBe('P26');
        expect(JSON.stringify(reply.body)).not.toMatch(/махфӣ|Суғд/);
      }
    }
    // Another shop gets its own, empty baskets, never this one.
    const other = (await t.signIn({ role: 'shop' })).cookie;
    expect((await t.request('GET', '/api/shop/baskets', { cookie: other })).body).toEqual({ items: [] });
    expect((await t.request('GET', `/api/shop/baskets/${firm.id}`, { cookie: other })).body).toMatchObject({ lines: [], total: 0 });
    expect(await stored()).toEqual([line]);
  });

  it('[003-AC12] [003-AC23] a shop learns only name, logo and phone of a firm, nothing of a hidden product, and its sent price never counts', async () => {
    const { firm, call, product, add } = await basketOf(t);
    const { id } = await product({ name: 'Чойи сабз', piecePrice: 1250 });
    const hidden = await product({ name: 'Чойи махфӣ', code: '4600', hidden: true });
    expect((await add(id, { quantity: 2, seenPrice: 1, price: 1, sum: 1 })).status).toBe(201);
    const page = (await call('GET', `/firms/${firm.id}`)).body;
    expect(Object.keys(page.firm).sort()).toEqual(['id', 'logoId', 'name', 'phone']);
    const list = (await call('GET', '/firms')).body;
    const one = (await call('GET', `/products/${id}`)).body;
    const basket = (await call('GET', `/baskets/${firm.id}`)).body;
    for (const seen of [...list.items, one.firm, basket.firm]) expect(Object.keys(seen).sort()).toEqual(['id', 'logoId', 'name']);
    expect(basket.total).toBe(2500);
    const answers = JSON.stringify([page, list, one, basket, (await call('GET', `/firms/${firm.id}?q=4600`)).body, (await call('GET', `/firms/${firm.id}/by-code?code=4600`)).body, (await call('GET', `/products/${hidden.id}`)).body]);
    expect(answers).not.toMatch(/махфӣ|hidden|size|sms/i);
    expect(answers).not.toContain(hidden.id);
  });

  it('[001-AC58] nobody becomes an admin through the site', async () => {
    await post('/codes', { purpose: 'register', phone: FIRM, lang: 'tg' });
    const ticket = cookieOf(await post('/register/verify', { phone: FIRM, code: code() }), 'register_ticket')!;
    expect((await post('/register/admin', { name: 'A', lang: 'tg' }, ticket)).status).toBeGreaterThanOrEqual(400);
    await post('/register/firm', { name: 'A', lang: 'tg', role: 'admin', status: 'approved' }, ticket);
    expect(await t.db.select().from(accounts)).toEqual([expect.objectContaining({ role: 'firm', status: 'pending' })]);
    expect(listRoutes(t.app).filter((route) => route.isPublic).map((route) => `${route.method} ${route.path}`).sort()).toEqual([
      'POST /api/auth/login', 'POST /api/auth/login/code', 'POST /api/auth/login/code/resend', 'POST /api/auth/reset', 'POST /api/auth/reset/verify',
      'POST /api/codes', 'POST /api/register/firm', 'POST /api/register/shop', 'POST /api/register/verify',
    ]);
  });

  it('[001-AC58] the admin password cannot be changed through the site', async () => {
    await saveAdmin(t.db, { phone: `+992${ADMIN}`, password: ADMIN_PASSWORD, now: t.clock.now() });
    await post('/codes', { purpose: 'reset', phone: ADMIN, lang: 'tg' });
    await settle();
    expect(t.sms.sent).toEqual([]);
    // Not even with a proof of another number or with the admin's own session.
    const { cookie } = await t.signIn({ role: 'admin' });
    expect((await post('/auth/password', { password: 'new-password-2', repeat: 'new-password-2' }, cookie)).status).toBe(403);
    expect((await post('/auth/reset', { password: 'new-password-2', repeat: 'new-password-2' }, cookie)).status).toBe(400);
    expect((await post('/auth/login', { phone: ADMIN, password: ADMIN_PASSWORD })).body).toMatchObject({ step: 'code' });
  });
});

const CARD = '4444333322221111';
const CONTACT = '+992905556677';

/** A firm with a card, a shop and one sent order between them, both signed in. */
async function oneOrder() {
  const o = await ordersOf(t);
  const firm = await t.signIn({ role: 'firm' });
  await t.db.update(accounts).set({ name: 'Фирмаи махфӣ', cardNumber: CARD, contactApp: 'whatsapp', contactPhone: CONTACT }).where(eq(accounts.id, firm.account.id));
  await t.db.update(accounts).set({ name: 'Мағозаи махфӣ', address: 'Кӯчаи махфӣ 7' }).where(eq(accounts.id, o.shop.account.id));
  const product = await o.product({ name: 'Чойи махфӣ' }, firm.account.id);
  const send = async (change: object = {}) => {
    await o.add(product.id);
    const [line] = (await o.call('GET', `/baskets/${firm.account.id}`)).body.lines;
    return o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'card', seen: [{ id: line.id, quantity: line.quantity, price: 1000, pieces: null }], ...change });
  };
  const sent = await send();
  expect(sent.status).toBe(201);
  return { o, firm, shop: o.shop, product, send, id: sent.body.id as string, sent };
}
/** Every request about one order, each with a body that would work for the right person. */
const requestsFor = (id: string) => ({
  shop: [['GET', `/shop/orders/${id}`], ['PUT', `/shop/orders/${id}`, { version: 1, payment: 'cash', seen: [], gone: [] }], ['POST', `/shop/orders/${id}/cancel`, { version: 1 }]],
  firm: [['GET', `/firm/orders/${id}`], ['POST', `/firm/orders/${id}/accept`, { version: 1, day: '2027-01-02' }], ['POST', `/firm/orders/${id}/day`, { version: 1, day: '2027-01-02' }], ['POST', `/firm/orders/${id}/return`, { version: 1 }]],
} as Record<'shop' | 'firm', [string, string, object?][]>);
const snapshot = async () => JSON.stringify(await Promise.all([orders, notices].map((table) => t.db.select().from(table))));
/** Each request is refused with P26, says nothing and changes nothing. */
async function refuses(cookie: string | undefined, requests: [string, string, object?][]) {
  const before = await snapshot();
  for (const [method, path, body] of requests) {
    const reply = await t.request(method, `/api${path}`, { cookie, body });
    expect([401, 403], `${method} ${path}`).toContain(reply.status);
    expect(reply.body.code, `${method} ${path}`).toBe('P26');
    expect(JSON.stringify(reply.body)).not.toMatch(/махфӣ|total|lines/);
  }
  expect(await snapshot()).toBe(before);
}

describe('Must NOT, orders', () => {
  it("[004-AC59] another's order and notifications are closed to another shop, another firm and the admin", async () => {
    const { id, firm } = await oneOrder();
    const all = requestsFor(id);
    const [mine] = (await t.request('GET', '/api/notices', { cookie: firm.cookie })).body.items;
    for (const [role, requests] of [['shop', all.shop], ['firm', all.firm], ['admin', [...all.shop, ...all.firm]]] as const) {
      const { cookie } = await t.signIn({ role });
      await refuses(cookie, [...requests, ['PUT', `/shop/orders/${id}`, {}], ['POST', `/firm/orders/${id}/return`, { version: 1, reason: 'x'.repeat(501) }], ['POST', '/notices/read', { lastId: mine.id }]]);
      const own = (await t.request('GET', '/api/notices', { cookie })).body;
      expect(JSON.stringify(own)).not.toContain('махфӣ');
      if (role !== 'admin') expect((await t.request('GET', `/api/${role}/orders`, { cookie })).body).toEqual({ items: [] });
    }
  });

  it('[004-AC60] a visitor, a pending and a rejected account send and see nothing', async () => {
    const { id, firm } = await oneOrder();
    const all = requestsFor(id);
    const send = { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [] };
    await refuses(undefined, [...all.shop, ...all.firm, ['GET', '/shop/orders'], ['GET', '/firm/orders'], ['GET', '/notices'], ['POST', '/shop/orders', send]]);
    for (const role of ['shop', 'firm'] as const) {
      for (const status of ['pending', 'rejected'] as const) {
        const { account, cookie } = await t.signIn({ role });
        await t.db.update(accounts).set({ status }).where(eq(accounts.id, account.id));
        await refuses(cookie, [...all[role], ['GET', `/${role}/orders`], ['POST', '/shop/orders', send]]);
      }
    }
  });

  it('[004-AC61] a firm learns nothing of a shop it has no order from, and sees no documents of any shop', async () => {
    const { firm, shop } = await oneOrder();
    const stranger = await t.signIn({ role: 'shop' });
    await t.db.update(accounts).set({ name: 'Дӯкони махфӣ' }).where(eq(accounts.id, stranger.account.id));
    const { id: photo } = await givenFile(t, stranger.account.id, 'photo');
    const papers = [(await givenFile(t, stranger.account.id, 'document')).id, (await givenFile(t, shop.account.id, 'document')).id];
    await refuses(firm.cookie, [photo, ...papers].map((id) => ['GET', `/files/${id}`]));
    await refuses(firm.cookie, [stranger, shop].map(({ account }) => ['GET', `/admin/accounts/${account.id}`]));
    expect(JSON.stringify((await t.request('GET', '/api/firm/orders', { cookie: firm.cookie })).body)).not.toContain('Дӯкони');
  });

  it('[004-AC62] nobody but the admin blocks, opens or reads the months', async () => {
    const { firm, shop } = await oneOrder();
    const state = async () => (await t.db.select({ id: accounts.id, status: accounts.status, reason: accounts.blockReason }).from(accounts).orderBy(accounts.id));
    const before = await state();
    for (const cookie of [undefined, shop.cookie, firm.cookie]) {
      for (const { account } of [firm, shop]) {
        await refuses(cookie, [['POST', `/admin/accounts/${account.id}/block`, { reason: 'x' }], ['POST', `/admin/accounts/${account.id}/unblock`], ['GET', `/admin/accounts/${account.id}/months`], ['GET', '/admin/accounts?status=blocked']]);
      }
    }
    expect(await state()).toEqual(before);
  });

  it("[004-AC63] the other role's actions are refused, also on an own order, and the admin has none of them", async () => {
    const { id, firm, shop, send } = await oneOrder();
    const all = requestsFor(id);
    await refuses(shop.cookie, [...all.firm, ['GET', '/firm/orders']]);
    await refuses(firm.cookie, [...all.shop, ['GET', '/shop/orders'], ['POST', '/shop/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [] }]]);
    const admin = await t.signIn({ role: 'admin' });
    await refuses(admin.cookie, [...all.shop, ...all.firm, ['GET', '/shop/orders'], ['GET', '/firm/orders'], ['POST', '/shop/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [] }]]);
    expect((await send()).status).toBe(201);
  });

  it("[004-AC59] [004-AC50] a firm's card and number reach no shop and no admin, and a block's reason not the other side", async () => {
    const { id, firm, shop, sent } = await oneOrder();
    const admin = (await t.signIn({ role: 'admin' })).cookie;
    const answers = [JSON.stringify(sent.body)];
    const ask = async (cookie: string, paths: string[]) => { for (const path of paths) { const reply = await t.request('GET', `/api${path}`, { cookie }); expect(reply.status, path).toBe(200); answers.push(JSON.stringify(reply.body)); } };
    const shopReads = ['/me', '/me/state', '/notices', '/shop/orders', `/shop/orders/${id}`, '/shop/firms', `/shop/firms/${firm.account.id}`, '/shop/baskets', `/shop/baskets/${firm.account.id}`];
    await ask(shop.cookie, shopReads);
    await t.request('POST', `/api/firm/orders/${id}/accept`, { cookie: firm.cookie, body: { version: 1, day: '2027-01-02' } });
    await ask(shop.cookie, shopReads);
    const about = [`/admin/accounts/${firm.account.id}`, `/admin/accounts/${firm.account.id}/months`, `/admin/accounts/${shop.account.id}`];
    await ask(admin, [...about, '/admin/accounts?status=approved', `/admin/accounts/${firm.account.id}/products`]);
    expect((await t.request('POST', `/api/admin/accounts/${firm.account.id}/block`, { cookie: admin, body: { reason: 'Сабаби ниҳонӣ' } })).status).toBe(201);
    const fromAdmin = answers.length;
    await ask(shop.cookie, ['/me', '/me/state', '/notices', '/shop/orders', `/shop/orders/${id}`, '/shop/firms', '/shop/baskets']);
    expect(answers.slice(fromAdmin).join('\n')).not.toMatch(/ниҳонӣ|blocked/);
    await ask(admin, [...about, '/admin/accounts?status=blocked']);
    expect(answers.join('\n')).not.toContain(CARD);
    expect(answers.join('\n')).not.toContain(CONTACT.slice(4));
  });

  it('[004-AC58] [004-AC59] the admin learns numbers of a month, never what was ordered', async () => {
    const { id, firm } = await oneOrder();
    await t.db.update(orders).set({ status: 'done', doneAt: t.clock.now() }).where(eq(orders.id, id));
    const { cookie } = await t.signIn({ role: 'admin' });
    expect((await t.request('GET', `/api/admin/accounts/${firm.account.id}/months`, { cookie })).body).toEqual({ items: [{ month: '2027-01', orders: 1, shops: 1 }] });
    expect(listRoutes(t.app).filter((route) => route.adminOnly && /order|notice/.test(route.path))).toEqual([]);
  });

  it('[004-AC10] a price from the screen never counts', async () => {
    const { o, firm, product, send } = await oneOrder();
    expect((await send({ total: 1, price: 1 })).status).toBe(201);
    await o.add(product.id);
    const firmId = firm.account.id;
    const [line] = (await o.call('GET', `/baskets/${firmId}`)).body.lines;
    const cheap = await o.call('POST', '/orders', { key: randomUUID(), firmId, payment: 'cash', seen: [{ id: line.id, quantity: 1, price: 1, pieces: null }] });
    expect(cheap).toMatchObject({ status: 409, body: { code: 'P48' } });
    expect((await t.db.select().from(orders)).map((row) => row.total)).toEqual([1000, 1000]);
  });
});

/** One order in every status there is. The shop and the firm are signed in. */
async function everyStatus() {
  t.clock.set('2027-01-01T08:00:00Z');
  const d = await dealsOf(t);
  await t.db.update(accounts).set({ cardNumber: CARD, contactApp: 'whatsapp', contactPhone: CONTACT }).where(eq(accounts.id, d.firm.account.id));
  const sent = await d.sent();
  const accepted = await d.accepted([{ quantity: 2 }]);
  const claimed = await d.accepted([{ quantity: 2 }]);
  const [line] = (await d.get('shop', claimed)).lines;
  await d.by('shop', 'claim', claimed, { lines: [{ id: line.id, quantity: 1, reason: 'short' }], comment: 'Шарҳи махфӣ' });
  const done = await d.accepted();
  await d.by('firm', 'confirm', done);
  await d.by('shop', 'confirm', done);
  const returned = await d.accepted();
  await d.by('firm', 'return', returned);
  const cancelled = await d.sent();
  await d.by('shop', 'cancel', cancelled);
  return { d, ids: { sent, accepted, claimed, done, returned, cancelled } };
}
type Requests = [string, string, object][];
/** The requests of delivery and return, each with a body that would work for the right person. */
const movesFor = (id: string, version: number): Record<'shop' | 'firm', Requests> => ({
  shop: [['POST', `/shop/orders/${id}/confirm`, { version }], ['POST', `/shop/orders/${id}/claim`, { version, lines: [] }]],
  firm: [['POST', `/firm/orders/${id}/confirm`, { version }], ['POST', `/firm/orders/${id}/claim/accept`, { version }], ['POST', `/firm/orders/${id}/claim/reject`, { version }]],
});

describe('Must NOT, delivery and return', () => {
  it("[005-AC38] a visitor, an unapproved person, another's shop or firm and the admin confirm, return and answer nothing", async () => {
    const { d, ids } = await everyStatus();
    for (const id of [ids.accepted, ids.claimed]) {
      const all = movesFor(id, (await d.stored(id)).version);
      await refuses(undefined, [...all.shop, ...all.firm]);
      for (const role of ['shop', 'firm'] as const) {
        for (const status of ['approved', 'pending', 'rejected'] as const) {
          const { account, cookie } = await t.signIn({ role });
          await t.db.update(accounts).set({ status }).where(eq(accounts.id, account.id));
          await refuses(cookie, all[role]);
        }
      }
      const admin = await t.signIn({ role: 'admin' });
      await refuses(admin.cookie, [...all.shop, ...all.firm]);
    }
  });

  it('[005-AC38] a stranger gets P26 whatever was sent, also what cannot be read as text', async () => {
    const { ids } = await everyStatus();
    const { cookie } = await t.signIn({ role: 'shop' });
    const odd = { toString: null };
    const lines = [null, 'x', { id: odd }, { id: 'x', quantity: odd }, { id: 'x', quantity: 1, reason: odd }];
    await refuses(cookie, lines.map((line) => ['POST', `/shop/orders/${ids.accepted}/claim`, { version: 1, lines: [line], comment: odd }]));
  });

  it("[005-AC39] the other role's move is refused on an own order in every status", async () => {
    const { d, ids } = await everyStatus();
    for (const [status, id] of Object.entries(ids)) {
      const all = movesFor(id, (await d.stored(id)).version);
      await refuses(d.cookies.shop, all.firm);
      await refuses(d.cookies.firm, all.shop);
      expect((await d.stored(id)).status).toBe(status);
    }
  });

  it('[005-AC32] a failure changes nothing', async () => {
    const { d, ids } = await everyStatus();
    const [line] = (await d.get('shop', ids.accepted)).lines;
    const moves = [
      () => d.by('shop', 'confirm', ids.accepted),
      () => d.by('shop', 'claim', ids.accepted, { lines: [{ id: line.id, quantity: 1, reason: 'short' }] }),
      () => d.by('firm', 'claim/accept', ids.claimed),
      () => d.by('firm', 'claim/reject', ids.claimed),
    ];
    const rows = async () => JSON.stringify(await Promise.all([orders, orderClaimLines, orderMoves, notices].map((table) => t.db.select().from(table))));
    const before = await rows();
    // The last thing each move writes is its notification, so this undoes everything it wrote before it.
    await t.db.execute(sql`alter table notices add constraint fail_for_test check (false) not valid`);
    try {
      for (const move of moves) expect(await move()).toMatchObject({ status: 500, body: { code: 'P28' } });
    } finally {
      await t.db.execute(sql`alter table notices drop constraint fail_for_test`);
    }
    expect(await rows()).toBe(before);
  });

  it('[005-AC38] no card or contact number leaves with an order, and the admin has only the numbers of the month', async () => {
    const { d, ids } = await everyStatus();
    for (const id of Object.values(ids)) {
      expect(JSON.stringify(await d.get('shop', id))).not.toMatch(new RegExp(`${CARD}|${CONTACT.slice(1)}`));
    }
    expect(JSON.stringify([await d.list('shop'), (await t.request('GET', '/api/notices', { cookie: d.cookies.shop })).body])).not.toContain(CARD);
    const admin = await t.signIn({ role: 'admin' });
    const months = await t.request('GET', `/api/admin/accounts/${d.firm.account.id}/months`, { cookie: admin.cookie });
    expect(months.body).toEqual({ items: [{ month: '2027-01', orders: 1, shops: 1 }] });
  });
});
