import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, files } from '../db/schema.js';
import { givenAccount, givenFile } from './fixtures.js';
import { cookieOf, startApp, type TestApp } from './harness.js';

let t: TestApp;
let cookie: string;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => {
  await t.reset();
  cookie = (await t.signIn({ role: 'admin' })).cookie;
});

const post = (path: string, body?: unknown) => t.request('POST', `/api/admin/${path}`, { cookie, body });
const approve = (id: string, body: object = {}) => post(`accounts/${id}/approve`, body);
const reject = (id: string, reason?: string) => post(`accounts/${id}/reject`, { reason });
const addFirm = (change: object = {}) => post('firms', { name: 'Фирмаи Нав', phone: '900112233', size: 'small', ...change });
const row = async (id: string) => (await t.db.select().from(accounts).where(eq(accounts.id, id)))[0]!;
const others = async () => (await t.db.select().from(accounts)).filter((a) => a.role !== 'admin');
const passwordIn = (text: string) => text.match(/(?:Парол|Пароль): (\S+)\./)![1]!;
const login = (phone: string, password: string) => t.request('POST', '/api/auth/login', { body: { phone, password } });

describe('approve and reject', () => {
  it('[001-AC31] shop approved and password sent', async () => {
    const shop = await givenAccount(t, { lang: 'ru' });
    const res = await approve(shop.id);
    expect([res.status, res.body]).toEqual([201, { smsFailed: false }]);
    expect(await row(shop.id)).toMatchObject({ status: 'approved', passwordIsTemporary: true, smsState: 'sent' });
    expect(t.sms.sent).toEqual([{ phone: shop.phone, text: expect.stringContaining(t.publicUrl) }]);
    const password = passwordIn(t.sms.sent[0]!.text);
    expect((await login(shop.phone, password)).body).toEqual({ step: 'set-password' });
    expect(JSON.stringify(res.body) + t.logs.join()).not.toContain(password);
  });

  it('[001-AC32] firm approved with its size', async () => {
    const firm = await givenAccount(t, { role: 'firm', lang: 'tg' });
    expect((await approve(firm.id, { size: 'large' })).status).toBe(201);
    expect(await row(firm.id)).toMatchObject({ status: 'approved', size: 'large' });
    expect(t.sms.sent[0]!.text).toContain('Парол: ');
  });

  it('[001-AC33] no size, no action', async () => {
    const firm = await givenAccount(t, { role: 'firm' });
    for (const res of [await approve(firm.id), await approve(firm.id, { size: 'huge' }), await addFirm({ size: undefined })]) {
      expect([res.status, res.body]).toEqual([400, { code: 'P16', field: 'size' }]);
    }
    expect((await row(firm.id)).status).toBe('pending');
    expect(await others()).toHaveLength(1);
    expect(t.sms.sent).toEqual([]);
  });

  it('[001-AC34] rejected with a reason and SMS', async () => {
    const shop = await givenAccount(t, { lang: 'ru' });
    expect((await reject(shop.id, '  Патент нечитаемый  ')).status).toBe(201);
    expect(await row(shop.id)).toMatchObject({ status: 'rejected', rejectReason: 'Патент нечитаемый', passwordHash: null });
    expect(t.sms.sent[0]!.text).toContain('Причина: Патент нечитаемый');
  });

  it('[001-AC35] an empty reason changes nothing', async () => {
    const shop = await givenAccount(t);
    for (const reason of [undefined, '', '   ']) {
      expect((await reject(shop.id, reason)).body).toEqual({ code: 'P18', field: 'reason' });
    }
    expect((await row(shop.id)).status).toBe('pending');
    expect(t.sms.sent).toEqual([]);
  });

  it('[001-AC36] a second decision, also at the same moment, gets P19 and sends no SMS', async () => {
    const shop = await givenAccount(t);
    const results = await Promise.all([approve(shop.id), reject(shop.id, 'Сабаб'), approve(shop.id)]);
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.body.code === 'P19')).toHaveLength(2);
    expect(t.sms.sent).toHaveLength(1);
    expect((await approve('00000000-0000-0000-0000-000000000000')).body).toEqual({ code: 'P19' });
  });

  it('[001-AC4] SMS uses the last language used', async () => {
    const ru = await givenAccount(t, { lang: 'ru' });
    await approve(ru.id);
    expect(t.sms.sent.at(-1)!.text).toContain('доступ открыт');
    const tg = await givenAccount(t, { lang: 'tg' });
    await approve(tg.id);
    expect(t.sms.sent.at(-1)!.text).toContain('иҷозат дода шуд');
  });

  it('[001-AC60] no chosen language means Tajik', async () => {
    await addFirm();
    expect(t.sms.sent[0]!.text).toContain('иҷозат дода шуд');
  });
});

describe('admin adds a firm', () => {
  it('[001-AC37] admin adds a firm', async () => {
    const res = await addFirm({ phone: '+992 900 11 22 33' });
    expect([res.status, res.body]).toEqual([201, { smsFailed: false }]);
    expect(await others()).toEqual([expect.objectContaining({
      role: 'firm', status: 'approved', size: 'small', phone: '+992900112233', name: 'Фирмаи Нав', passwordIsTemporary: true, lang: null,
    })]);
    expect((await login('900112233', passwordIn(t.sms.sent[0]!.text))).body).toEqual({ step: 'set-password' });
  });

  it('[001-AC37] name and phone are needed', async () => {
    expect((await addFirm({ name: ' ' })).body).toEqual({ code: 'P10', field: 'name' });
    expect((await addFirm({ phone: '123' })).body).toEqual({ code: 'P02', field: 'phone' });
  });

  it('[001-AC38] a taken number gets P20', async () => {
    for (const status of ['pending', 'approved'] as const) {
      await t.db.delete(accounts).where(eq(accounts.phone, '+992900112233'));
      await givenAccount(t, { phone: '+992900112233', status });
      const res = await addFirm();
      expect([res.status, res.body], status).toEqual([409, { code: 'P20' }]);
    }
    expect(t.sms.sent).toEqual([]);
  });

  it('[001-AC62] an added firm replaces the rejected request', async () => {
    const old = await givenAccount(t, { phone: '+992900112233', status: 'rejected', rejectReason: 'x' });
    await givenFile(t, old.id, 'document');
    expect((await addFirm()).status).toBe(201);
    const [firm] = await others();
    expect(firm).toMatchObject({ role: 'firm', status: 'approved', rejectReason: null });
    expect(firm!.id).not.toBe(old.id);
    expect(await t.db.select().from(files)).toEqual([]);
  });

  it('[001-AC37] [001-AC62] the firm gets its password when an old file cannot be removed from the disk', async () => {
    const old = await givenAccount(t, { phone: '+992900112233', status: 'rejected', rejectReason: 'x' });
    t.disk.keeps = [(await givenFile(t, old.id, 'document')).storedName];
    const res = await addFirm();
    expect([res.status, res.body]).toEqual([201, { smsFailed: false }]);
    expect((await login('900112233', passwordIn(t.sms.sent[0]!.text))).body).toEqual({ step: 'set-password' });
  });

  it('[001-AC31] a shop cannot call these', async () => {
    const shop = await t.signIn({ role: 'shop' });
    const res = await t.request('POST', '/api/admin/firms', { cookie: shop.cookie, body: {} });
    expect(res.status).toBe(403);
    expect(cookieOf(res, 'sid')).toBeUndefined();
  });
});
