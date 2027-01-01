import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { givenAccount, givenFile } from './fixtures.js';
import { cookieOf, startApp, type TestApp } from './harness.js';
import { pdf } from './samples.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

/** A shop registered through the real form, so that its files are really on disk. */
async function registeredShop(phone = '900112233') {
  await t.request('POST', '/api/codes', { body: { purpose: 'register', phone, lang: 'tg' } });
  const code = t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
  const ticket = cookieOf(await t.request('POST', '/api/register/verify', { body: { phone, code } }), 'register_ticket')!;
  const form = new FormData();
  for (const [name, value] of Object.entries({ name: 'Мағоза', address: 'Кӯчаи 1', lat: '38.5', lng: '68.7', lang: 'tg' })) form.append(name, value);
  form.append('documents', new Blob([new Uint8Array(pdf())]), 'патент.pdf');
  form.append('photo', new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0])]), 'shop.jpg');
  await t.request('POST', '/api/register/shop', { cookie: ticket, form });
  const admin = await t.signIn({ role: 'admin' });
  const shop = (await t.db.query.accounts.findMany()).find((a) => a.phone === `+992${phone}`)!;
  await t.request('POST', `/api/admin/accounts/${shop.id}/approve`, { cookie: admin.cookie, body: {} });
  const password = t.sms.sent.at(-1)!.text.match(/Парол: (\S+)\./)![1]!;
  const sid = cookieOf(await t.request('POST', '/api/auth/login', { body: { phone, password } }), 'sid')!;
  await t.request('POST', '/api/auth/password', { cookie: sid, body: { password: 'own-password', repeat: 'own-password' } });
  return { cookie: sid, admin: admin.cookie, id: shop.id };
}
const me = async (cookie: string) => (await t.request('GET', '/api/me', { cookie })).body;

describe('own profile and files', () => {
  it('[001-AC48] shop profile', async () => {
    const shop = await registeredShop();
    const profile = await me(shop.cookie);
    expect(profile).toMatchObject({
      role: 'shop', name: 'Мағоза', phone: '+992900112233', address: 'Кӯчаи 1', lat: 38.5, lng: 68.7,
      documents: [{ name: 'патент.pdf', mime: 'application/pdf' }], photo: { mime: 'image/jpeg' },
    });
    const file = await t.request('GET', `/api/files/${profile.documents[0].id}`, { cookie: shop.cookie });
    expect([file.status, String(file.body).slice(0, 5)]).toEqual([200, '%PDF-']);
  });

  it('[001-AC49] firm profile', async () => {
    const firm = await t.signIn({ role: 'firm' });
    expect(await me(firm.cookie)).toEqual({ role: 'firm', name: 'Test', phone: firm.account.phone, lang: null, mustSetPassword: false, logo: null, payment: { card: null, app: null, phone: null } });
  });

  it('[001-AC48] the chosen language is kept with the account', async () => {
    const firm = await t.signIn({ role: 'firm' });
    expect((await t.request('PUT', '/api/me/lang', { cookie: firm.cookie, body: { lang: 'ru' } })).status).toBe(200);
    expect((await me(firm.cookie)).lang).toBe('ru');
  });

  it('[001-AC56] a visitor gets no data or file', async () => {
    const shop = await registeredShop();
    const id = (await me(shop.cookie)).documents[0].id;
    for (const path of ['/api/me', `/api/files/${id}`, '/api/files/anything']) {
      const res = await t.request('GET', path);
      expect([res.status, res.body], path).toEqual([401, { code: 'P26', reason: 'none' }]);
    }
  });

  it("[001-AC57] no admin data and no one else's file", async () => {
    const shop = await registeredShop();
    const id = (await me(shop.cookie)).documents[0].id;
    const other = await t.signIn({ role: 'shop' });
    const firm = await t.signIn({ role: 'firm' });
    const theirs = await givenFile(t, (await givenAccount(t)).id, 'document');
    for (const [cookie, path] of [
      [other.cookie, `/api/files/${id}`], [firm.cookie, `/api/files/${id}`], [shop.cookie, `/api/files/${theirs.id}`],
      [shop.cookie, '/api/files/00000000-0000-0000-0000-000000000000'], [other.cookie, `/api/admin/accounts/${shop.id}`],
    ] as const) {
      const res = await t.request('GET', path, { cookie });
      expect([res.status, res.body], path).toEqual([403, { code: 'P26' }]);
    }
    expect((await t.request('GET', `/api/files/${id}`, { cookie: shop.admin })).status).toBe(200);
  });
});
