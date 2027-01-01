import { hash } from '@node-rs/argon2';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts } from '../db/schema.js';
import { givenAccount, givenProduct } from './fixtures.js';
import { cookieOf, listRoutes, startApp, type TestApp } from './harness.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

/** Everything a blocked firm or shop may still use (ADR-0011). Anything else stays closed to it. */
const OPEN = [
  'GET /api/me', 'PUT /api/me/logo', 'PUT /api/me/lang', 'PUT /api/me/payment', 'GET /api/me/state',
  'POST /api/auth/password', 'POST /api/auth/logout', 'GET /api/files/:id',
  'GET /api/products', 'GET /api/products/by-code', 'GET /api/products/:id', 'POST /api/products', 'PUT /api/products/:id',
  'PUT /api/products/:id/hidden', 'DELETE /api/products/:id',
  'GET /api/notices', 'POST /api/notices/read',
  'GET /api/firm/orders', 'GET /api/firm/orders/:id', 'POST /api/firm/orders/:id/accept', 'POST /api/firm/orders/:id/day', 'POST /api/firm/orders/:id/return', 'POST /api/firm/orders/:id/confirm', 'POST /api/firm/orders/:id/claim/accept', 'POST /api/firm/orders/:id/claim/reject',
  'GET /api/shop/orders', 'GET /api/shop/orders/:id', 'GET /api/shop/orders/:id/draft', 'PUT /api/shop/orders/:id', 'POST /api/shop/orders/:id/cancel', 'POST /api/shop/orders/:id/confirm', 'POST /api/shop/orders/:id/claim',
];

const block = (id: string, reason = 'Қоида вайрон шуд') => t.db.update(accounts).set({ status: 'blocked', blockReason: reason }).where(eq(accounts.id, id));

describe('a blocked account', () => {
  it('[004-AC51] signs in and sees why', async () => {
    await givenAccount(t, { phone: '+992900112233', status: 'blocked', blockReason: 'Қарз', passwordHash: await hash('own-password') });
    const res = await t.request('POST', '/api/auth/login', { body: { phone: '900112233', password: 'own-password' } });
    expect(res.body).toEqual({ step: 'done' });
    const me = await t.request('GET', '/api/me', { cookie: cookieOf(res, 'sid')! });
    expect(me.body).toMatchObject({ role: 'shop', blockReason: 'Қарз' });
  });

  it('[004-AC51] an account that is not blocked has no reason to show', async () => {
    const shop = await t.signIn({ role: 'shop' });
    expect((await t.request('GET', '/api/me', { cookie: shop.cookie })).body).not.toHaveProperty('blockReason');
  });

  it('[004-AC51] only the written routes are open to it', () => {
    for (const route of listRoutes(t.app).filter((r) => !r.isPublic && !r.adminOnly)) {
      const name = `${route.method} ${route.path}`;
      expect(route.allowsBlocked, name).toBe(OPEN.includes(name));
    }
  });

  it('[004-AC52] no catalogue, basket or picture of a firm for a blocked shop', async () => {
    const shop = await t.signIn({ role: 'shop' });
    const firm = await givenAccount(t, { role: 'firm', status: 'approved' });
    const product = await givenProduct(t, firm.id);
    await block(shop.account.id);
    for (const path of ['/api/shop/firms', `/api/shop/firms/${firm.id}`, `/api/shop/products/${product.id}`, '/api/shop/baskets', `/api/files/${product.photoId}`]) {
      const res = await t.request('GET', path, { cookie: shop.cookie });
      expect(res.status, path).toBe(403);
      expect(res.body.code, path).toBe('P26');
    }
    const add = await t.request('POST', '/api/shop/lines', { cookie: shop.cookie, body: {} });
    expect(add).toMatchObject({ status: 403, body: { code: 'P26', reason: 'blocked' } });
  });

  it('[004-AC57] gets a code and sets a new password', async () => {
    await givenAccount(t, { phone: '+992900112233', status: 'blocked', blockReason: 'x', passwordHash: await hash('old-password') });
    await t.request('POST', '/api/codes', { body: { purpose: 'reset', phone: '900112233', lang: 'tg' } });
    await new Promise((resolve) => setTimeout(resolve, 50));
    const code = t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
    const verified = await t.request('POST', '/api/auth/reset/verify', { body: { phone: '900112233', code } });
    const done = await t.request('POST', '/api/auth/reset', { cookie: cookieOf(verified, 'reset_ticket')!, body: { password: 'new-password', repeat: 'new-password' } });
    expect(done.status).toBe(201);
    expect((await t.request('GET', '/api/me', { cookie: cookieOf(done, 'sid')! })).body).toMatchObject({ blockReason: 'x' });
  });

  it('[004-AC48] its number cannot register again, which would delete it', async () => {
    const firm = await givenAccount(t, { phone: '+992900112233', role: 'firm', status: 'blocked', blockReason: 'x' });
    await t.request('POST', '/api/codes', { body: { purpose: 'register', phone: '900112233', lang: 'tg' } });
    const code = t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
    const res = await t.request('POST', '/api/register/verify', { body: { phone: '900112233', code } });
    expect(res.body).toEqual({ state: 'registered' });
    const admin = await t.signIn({ role: 'admin' });
    const again = await t.request('POST', '/api/admin/firms', { cookie: admin.cookie, body: { name: 'Нав', phone: '900112233', size: 'small' } });
    expect(again.status).toBe(409);
    expect(await t.db.select().from(accounts).where(eq(accounts.id, firm.id))).toHaveLength(1);
  });
});
