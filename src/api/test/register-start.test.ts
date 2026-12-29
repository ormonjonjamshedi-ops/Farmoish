import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts } from '../db/schema.js';
import { cookieOf, startApp, type TestApp } from './harness.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const PHONE = '900112233';

async function confirm(phone = PHONE) {
  await t.request('POST', '/api/codes', { body: { purpose: 'register', phone, lang: 'tg' } });
  const code = t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
  return t.request('POST', '/api/register/verify', { body: { phone, code } });
}
const existing = (status: 'pending' | 'approved' | 'rejected', role: 'firm' | 'shop' | 'admin' = 'shop') =>
  t.db.insert(accounts).values({ phone: `+992${PHONE}`, role, status, name: 'Old', submittedAt: t.clock.now() });

describe('registration start', () => {
  it('[001-AC8] a right code within 5 minutes opens the form', async () => {
    const res = await confirm();
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ state: 'form' });
    expect(cookieOf(res, 'register_ticket')).toBeDefined();
  });

  it('[001-AC8] a rejected number gets the form again', async () => {
    await existing('rejected');
    expect((await confirm()).body).toEqual({ state: 'form' });
  });

  it('[001-AC14] a pending number gets P07', async () => {
    await existing('pending');
    const res = await confirm();
    expect(res.body).toEqual({ state: 'pending' });
    expect(cookieOf(res, 'register_ticket')).toBeUndefined();
  });

  it('[001-AC15] a registered number gets P08', async () => {
    for (const role of ['firm', 'shop', 'admin'] as const) {
      await t.reset();
      await existing('approved', role);
      const res = await confirm();
      expect(res.body, role).toEqual({ state: 'registered' });
      expect(cookieOf(res, 'register_ticket')).toBeUndefined();
    }
  });

  it('[001-AC8] a wrong code gives no ticket', async () => {
    const res = await t.request('POST', '/api/register/verify', { body: { phone: PHONE, code: '123456' } });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'P03', field: 'code' });
    expect(res.cookies).toEqual([]);
  });
});
