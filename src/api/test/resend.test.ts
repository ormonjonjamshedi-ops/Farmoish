import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts } from '../db/schema.js';
import { givenAccount } from './fixtures.js';
import { cookieOf, startApp, type TestApp } from './harness.js';

let t: TestApp;
let cookie: string;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => {
  await t.reset();
  cookie = (await t.signIn({ role: 'admin' })).cookie;
});

const post = (path: string, body?: unknown) => t.request('POST', `/api/admin/accounts/${path}`, { cookie, body });
const details = async (id: string) => (await t.request('GET', `/api/admin/accounts/${id}`, { cookie })).body;
const row = async (id: string) => (await t.db.select().from(accounts).where(eq(accounts.id, id)))[0]!;
const lastPassword = () => t.sms.sent.at(-1)!.text.match(/Парол: (\S+)\./)![1]!;
const login = (phone: string, password: string) => t.request('POST', '/api/auth/login', { body: { phone, password } });

describe('a refused SMS and sending again', () => {
  it('[001-AC39] a refused SMS keeps the status', async () => {
    const shop = await givenAccount(t);
    const other = await givenAccount(t);
    t.sms.refuse = true;
    expect((await post(`${shop.id}/approve`)).body).toEqual({ smsFailed: true });
    expect((await post(`${other.id}/reject`, { reason: 'Сабаб' })).body).toEqual({ smsFailed: true });
    expect([(await row(shop.id)).status, (await row(other.id)).status]).toEqual(['approved', 'rejected']);
    expect((await details(shop.id)).smsFailed).toBe(true);
  });

  it('[001-AC39] a message lost while sending counts as failed after a minute', async () => {
    const shop = await givenAccount(t, { status: 'approved', passwordIsTemporary: true, smsState: 'sending', smsStartedAt: t.clock.now() });
    expect((await details(shop.id)).smsFailed).toBe(false);
    t.clock.advance(61_000);
    expect((await details(shop.id)).smsFailed).toBe(true);
  });

  it('[001-AC63] when sending again is offered', async () => {
    const offered = async (change: Parameters<typeof givenAccount>[1]) => (await details((await givenAccount(t, change)).id)).canResend;
    expect(await offered({ status: 'rejected' })).toBe(true);
    expect(await offered({ status: 'approved', passwordIsTemporary: true })).toBe(true);
    expect(await offered({ status: 'approved', passwordIsTemporary: false })).toBe(false);
    expect(await offered({ status: 'pending' })).toBe(false);
  });

  it('[001-AC40] a new password works and the old one does not', async () => {
    const shop = await givenAccount(t);
    await post(`${shop.id}/approve`);
    const first = lastPassword();
    const session = cookieOf(await login(shop.phone, first), 'sid')!;
    const res = await post(`${shop.id}/resend`);
    expect([res.status, res.body]).toEqual([201, { smsFailed: false }]);
    const second = lastPassword();
    expect(second).not.toBe(first);
    expect((await login(shop.phone, first)).body).toEqual({ code: 'P23' });
    expect((await login(shop.phone, second)).body).toEqual({ step: 'set-password' });
    expect((await t.request('GET', '/api/me', { cookie: session })).status).toBe(401);
  });

  it('[001-AC41] the same reason is sent again', async () => {
    const shop = await givenAccount(t);
    t.sms.refuse = true;
    await post(`${shop.id}/reject`, { reason: 'Сурат норавшан' });
    t.sms.refuse = false;
    expect((await post(`${shop.id}/resend`)).body).toEqual({ smsFailed: false });
    expect(t.sms.sent.at(-1)!.text).toContain('Сабаб: Сурат норавшан.');
    expect((await details(shop.id)).smsFailed).toBe(false);
  });

  it('[001-AC64] an own password is never replaced', async () => {
    const shop = await givenAccount(t);
    await post(`${shop.id}/approve`);
    const session = cookieOf(await login(shop.phone, lastPassword()), 'sid')!;
    await t.request('POST', '/api/auth/password', { cookie: session, body: { password: 'my-own-password', repeat: 'my-own-password' } });
    const before = (await row(shop.id)).passwordHash;
    const sent = t.sms.sent.length;
    const res = await post(`${shop.id}/resend`);
    expect([res.status, res.body]).toEqual([409, { code: 'P19' }]);
    expect((await row(shop.id)).passwordHash).toBe(before);
    expect(t.sms.sent).toHaveLength(sent);
    expect((await login(shop.phone, 'my-own-password')).body).toEqual({ step: 'done' });
  });
});
