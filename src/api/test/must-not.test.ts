import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, files, loginAttempts, phoneCodes, sessions, tickets } from '../db/schema.js';
import { saveAdmin } from '../auth/admin-account.js';
import { cookieOf, listRoutes, startApp, type TestApp } from './harness.js';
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
