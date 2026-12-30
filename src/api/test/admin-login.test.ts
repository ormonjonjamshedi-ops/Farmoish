import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { saveAdmin } from '../auth/admin-account.js';
import { cookieOf, startApp, type TestApp } from './harness.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const PHONE = '900000001';
const HOUR = 3600_000;
const admin = () => saveAdmin(t.db, { phone: `+992${PHONE}`, password: 'admin-password', now: t.clock.now() });
const login = (password = 'admin-password') => t.request('POST', '/api/auth/login', { body: { phone: PHONE, password } });
const lastCode = () => t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
const sendCode = (cookie: string, code: string) => t.request('POST', '/api/auth/login/code', { cookie, body: { code } });
const me = (cookie: string) => t.request('GET', '/api/me', { cookie });
async function signIn() {
  const ticket = cookieOf(await login(), 'login_ticket')!;
  return cookieOf(await sendCode(ticket, lastCode()), 'sid')!;
}

describe('admin login', () => {
  it('[001-AC24] a right password alone does not sign the admin in', async () => {
    await admin();
    const res = await login();
    expect(res.body).toEqual({ step: 'code', retryAfterSec: 60 });
    expect(cookieOf(res, 'sid')).toBeUndefined();
    expect(cookieOf(res, 'login_ticket')).toBeDefined();
    expect(t.sms.sent).toEqual([{ phone: `+992${PHONE}`, text: expect.stringMatching(/\d{6}/) }]);
    expect((await me(cookieOf(res, 'login_ticket')!)).status).toBe(401);
  });

  it('[001-AC24] a wrong password sends no code', async () => {
    await admin();
    expect((await login('wrong-password')).body).toEqual({ code: 'P23' });
    expect(t.sms.sent).toEqual([]);
  });

  it('[001-AC25] the right code signs the admin in', async () => {
    await admin();
    const ticket = cookieOf(await login(), 'login_ticket')!;
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    expect((await sendCode(ticket, wrong)).body).toEqual({ code: 'P03', field: 'code' });
    const res = await sendCode(ticket, lastCode());
    expect(res.status).toBe(201);
    expect((await me(cookieOf(res, 'sid')!)).body).toMatchObject({ role: 'admin' });
    expect((await sendCode(ticket, lastCode())).status).toBe(400);
  });

  it('[001-AC25] a code can be asked for again after a minute', async () => {
    await admin();
    const ticket = cookieOf(await login(), 'login_ticket')!;
    const resend = () => t.request('POST', '/api/auth/login/code/resend', { cookie: ticket });
    expect((await resend()).body.retryAfterSec).toBeGreaterThan(0);
    t.clock.advance(61_000);
    expect((await resend()).status).toBe(201);
    expect(t.sms.sent).toHaveLength(2);
    expect((await t.request('POST', '/api/auth/login/code/resend')).status).toBe(400);
  });

  it('[001-AC53] admin session ends after 12 hours', async () => {
    await admin();
    const cookie = await signIn();
    t.clock.advance(12 * HOUR - 1000);
    expect((await me(cookie)).status).toBe(200);
    t.clock.advance(2000);
    expect((await me(cookie)).body).toEqual({ code: 'P26', reason: 'ended' });
  });

  it('[001-AC24] changing the admin password ends open sessions', async () => {
    await admin();
    const cookie = await signIn();
    await saveAdmin(t.db, { phone: `+992${PHONE}`, password: 'another-password', now: t.clock.now() });
    expect((await me(cookie)).status).toBe(401);
    expect((await login()).body).toEqual({ code: 'P23' });
  });

  it('[001-AC24] a firm or shop number cannot be turned into an admin', async () => {
    await t.signIn({ role: 'shop' });
    const [shop] = await t.db.query.accounts.findMany();
    await expect(saveAdmin(t.db, { phone: shop!.phone, password: 'admin-password', now: t.clock.now() })).rejects.toThrow();
  });
});
