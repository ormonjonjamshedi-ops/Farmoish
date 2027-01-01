import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); });

const save = (body: object, cookie = firm.cookie) => t.request('PUT', '/api/me/payment', { cookie, body });
const shown = async () => (await t.request('GET', '/api/me', { cookie: firm.cookie })).body.payment;
const full = { card: '1234 5678 9012 3456', app: 'telegram', phone: '900 11 22 33' };
const kept = { card: '1234567890123456', app: 'telegram', phone: '+992900112233' };

describe("a firm's card and WhatsApp or Telegram number", () => {
  it('[004-AC1] kept, shown to the firm, cleared by an empty field', async () => {
    expect(await shown()).toEqual({ card: null, app: null, phone: null });
    expect(await save(full)).toMatchObject({ status: 200, body: {} });
    expect(await shown()).toEqual(kept);
    await save({ card: '', app: 'telegram', phone: full.phone });
    expect(await shown()).toEqual({ ...kept, card: null });
    await save({ card: full.card, app: 'whatsapp', phone: '  ' });
    expect(await shown()).toEqual({ card: kept.card, app: null, phone: null });
  });

  it('[004-AC2] a card number that is not 16 digits changes nothing', async () => {
    await save(full);
    for (const card of ['1234', '12345678901234567', 'abcd 5678 9012 3456']) {
      expect(await save({ ...full, card, phone: '911111111' }), card).toMatchObject({ status: 400, body: { code: 'P60', field: 'card' } });
    }
    expect(await shown()).toEqual(kept);
  });

  it('[004-AC3] a wrong number, or no app chosen, changes nothing', async () => {
    await save(full);
    expect(await save({ ...full, card: '', phone: '12345' })).toMatchObject({ status: 400, body: { code: 'P02', field: 'phone' } });
    for (const app of [undefined, '', 'viber']) {
      expect(await save({ ...full, app }), String(app)).toMatchObject({ status: 400, body: { code: 'P10', field: 'app' } });
    }
    expect(await shown()).toEqual(kept);
  });

  it('[004-AC3] only a firm has them', async () => {
    const shop = await t.signIn({ role: 'shop' });
    expect((await save(full, shop.cookie)).status).toBe(403);
    expect((await t.request('GET', '/api/me', { cookie: shop.cookie })).body).not.toHaveProperty('payment');
  });
});
