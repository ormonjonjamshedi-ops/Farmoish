import { hash } from '@node-rs/argon2';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { givenAccount } from './fixtures.js';
import { cookieOf, startApp, type TestApp } from './harness.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const PHONE = '900112233';
const UNKNOWN = '911111111';
const approved = async () => givenAccount(t, { phone: `+992${PHONE}`, status: 'approved', passwordHash: await hash('old-password') });
const ask = (phone = PHONE) => t.request('POST', '/api/codes', { body: { purpose: 'reset', phone, lang: 'tg' } });
const verify = (code: string, phone = PHONE) => t.request('POST', '/api/auth/reset/verify', { body: { phone, code } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
const lastCode = () => t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
const login = (password: string) => t.request('POST', '/api/auth/login', { body: { phone: PHONE, password } });
const reset = (cookie: string, password: string, repeat = password) =>
  t.request('POST', '/api/auth/reset', { cookie, body: { password, repeat } });
const answer = (r: { status: number; body: unknown }) => [r.status, r.body];

describe('forgotten password', () => {
  it('[001-AC50] the same answers and limits for every number, SMS only to approved firms and shops', async () => {
    await approved();
    await givenAccount(t, { phone: '+992922222222', status: 'pending' });
    await t.signIn({ role: 'admin' });
    const admin = (await t.db.query.accounts.findMany()).find((a) => a.role === 'admin')!;
    const phones = [PHONE, UNKNOWN, '922222222', admin.phone];
    for (let i = 0; i < 5; i++) {
      const results = await Promise.all(phones.map((p) => ask(p)));
      expect(new Set(results.map((r) => JSON.stringify(answer(r)))).size).toBe(1);
      t.clock.advance(61_000);
    }
    for (const phone of phones) expect(answer(await ask(phone))).toEqual([429, { code: 'P05' }]);
    await settle();
    expect(new Set(t.sms.sent.map((m) => m.phone))).toEqual(new Set([`+992${PHONE}`]));
    expect(t.sms.sent).toHaveLength(5);
  });

  it('[001-AC50] wrong codes are answered the same for every number', async () => {
    await approved();
    await ask(); await ask(UNKNOWN);
    await settle();
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      expect(answer(await verify(wrong))).toEqual(answer(await verify(wrong, UNKNOWN)));
    }
  });

  it('[001-AC4] the language of the reset page becomes the one of the account', async () => {
    await approved();
    const langNow = async () => (await t.db.query.accounts.findMany())[0]!.lang;
    await ask();
    await settle();
    const cookie = cookieOf(await verify(lastCode()), 'reset_ticket')!;
    const body = { password: 'new-password', repeat: 'new-password', lang: 'ru' };
    expect((await t.request('POST', '/api/auth/reset', { cookie, body })).status).toBe(201);
    expect(await langNow()).toBe('ru');
  });

  it('[001-AC65] a refused SMS changes nothing in the answer', async () => {
    await approved();
    t.sms.refuse = true;
    for (let i = 0; i < 5; i++) {
      expect(answer(await ask())).toEqual(answer(await ask(UNKNOWN)));
      await settle();
      t.clock.advance(61_000);
    }
    expect(answer(await ask())).toEqual(answer(await ask(UNKNOWN)));
  });

  it('[001-AC51] password changed, other sessions ended, lock lifted', async () => {
    await approved();
    const other = cookieOf(await login('old-password'), 'sid')!;
    for (let i = 0; i < 5; i++) await login('wrong-password');
    await ask();
    await settle();
    const ticket = cookieOf(await verify(lastCode()), 'reset_ticket')!;
    expect(answer(await reset(ticket, '1234567'))).toEqual([400, { code: 'P22', field: 'password' }]);
    const res = await reset(ticket, 'brand-new-password');
    expect(res.status).toBe(201);
    expect((await t.request('GET', '/api/me', { cookie: cookieOf(res, 'sid')! })).body).toMatchObject({ mustSetPassword: false });
    expect((await t.request('GET', '/api/me', { cookie: other })).status).toBe(401);
    expect((await login('old-password')).body).toEqual({ code: 'P23' });
    expect((await login('brand-new-password')).body).toEqual({ step: 'done' });
    expect((await reset(ticket, 'once-more-password')).status).toBe(400);
  });

  it('[001-AC51] without the code there is no change', async () => {
    await approved();
    expect(answer(await t.request('POST', '/api/auth/reset', { body: { password: 'brand-new-password', repeat: 'brand-new-password' } })))
      .toEqual([400, { code: 'P03' }]);
  });
});
