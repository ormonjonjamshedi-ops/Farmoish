import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts, files } from '../db/schema.js';
import { cookieOf, startApp, type TestApp } from './harness.js';
import { jpeg, pdf, png } from './samples.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const PHONE = '900112233';
const FULL = '+992900112233';

async function ticket(phone = PHONE) {
  await t.request('POST', '/api/codes', { body: { purpose: 'register', phone, lang: 'ru' } });
  const code = t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
  const res = await t.request('POST', '/api/register/verify', { body: { phone, code } });
  t.clock.advance(61_000);
  return cookieOf(res, 'register_ticket')!;
}

type Part = [string, string] | [string, Buffer, string];
const blob = (content: Buffer) => new Blob([new Uint8Array(content)]);
function shopForm(change: { skip?: string[]; extra?: Part[] } = {}) {
  const parts: Part[] = [
    ['name', 'Мағозаи Ман'], ['address', 'Душанбе, кӯчаи 1'], ['lat', '38.56'], ['lng', '68.78'], ['lang', 'ru'],
    ['documents', pdf(), 'патент.pdf'], ['documents', jpeg(), 'андоз.jpg'], ['photo', png(), 'shop.png'],
    ...(change.extra ?? []),
  ];
  const form = new FormData();
  for (const [name, value, fileName] of parts) {
    if (change.skip?.includes(name)) continue;
    if (typeof value === 'string') form.append(name, value);
    else form.append(name, blob(value), fileName);
  }
  return form;
}
const sendShop = (cookie: string, form = shopForm()) => t.request('POST', '/api/register/shop', { cookie, form });
const sendFirm = (cookie: string, name = 'Фирмаи Ман') => t.request('POST', '/api/register/firm', { cookie, body: { name, lang: 'ru' } });
const rows = () => t.db.select().from(accounts);

describe('registration forms', () => {
  it('[001-AC16] firm request is pending', async () => {
    const res = await sendFirm(await ticket());
    expect(res.status).toBe(201);
    expect(await rows()).toEqual([expect.objectContaining({
      phone: FULL, role: 'firm', status: 'pending', name: 'Фирмаи Ман', lang: 'ru', passwordHash: null,
    })]);
  });

  it('[001-AC17] shop request is pending with all its data', async () => {
    const res = await sendShop(await ticket());
    expect(res.status).toBe(201);
    const [shop] = await rows();
    expect(shop).toMatchObject({ role: 'shop', status: 'pending', name: 'Мағозаи Ман', address: 'Душанбе, кӯчаи 1', lat: 38.56, lng: 68.78 });
    const stored = await t.db.select().from(files).where(eq(files.accountId, shop!.id));
    expect(stored.map((f) => [f.kind, f.mime, f.originalName]).sort()).toEqual([
      ['document', 'application/pdf', 'патент.pdf'], ['document', 'image/jpeg', 'андоз.jpg'], ['photo', 'image/png', 'shop.png'],
    ]);
    expect((await t.storedFiles()).sort()).toEqual(stored.map((f) => f.storedName).sort());
  });

  it('[001-AC17] the ticket works once and is needed', async () => {
    const cookie = await ticket();
    await sendFirm(cookie);
    expect((await sendFirm(cookie)).body).toEqual({ code: 'P03' });
    const without = await t.request('POST', '/api/register/shop', { form: shopForm() });
    expect(without.status).toBe(400);
    expect(await rows()).toHaveLength(1);
  });

  it('[001-AC18] a new form replaces the rejected request', async () => {
    await sendShop(await ticket());
    await t.db.update(accounts).set({ status: 'rejected', rejectReason: 'Сурат норавшан' });
    const [old] = await rows();
    expect((await sendFirm(await ticket(), 'Фирмаи Нав')).status).toBe(201);
    const [now] = await rows();
    expect(now).toMatchObject({ role: 'firm', status: 'pending', name: 'Фирмаи Нав', rejectReason: null });
    expect(now!.id).not.toBe(old!.id);
    expect(await t.db.select().from(files)).toEqual([]);
    expect(await t.storedFiles()).toEqual([]);
  });

  it('[001-AC18] a new form is taken when an old file cannot be removed from the disk', async () => {
    await sendShop(await ticket());
    await t.db.update(accounts).set({ status: 'rejected', rejectReason: 'Сурат норавшан' });
    t.disk.keeps = await t.storedFiles();
    expect(t.disk.keeps).toHaveLength(3);
    expect((await sendFirm(await ticket(), 'Фирмаи Нав')).status).toBe(201);
    expect(await rows()).toEqual([expect.objectContaining({ role: 'firm', status: 'pending', name: 'Фирмаи Нав' })]);
  });

  it('[001-AC19] an empty field creates nothing', async () => {
    const cookie = await ticket();
    expect((await sendFirm(cookie, '   ')).body).toEqual({ code: 'P10', field: 'name' });
    const cases: [string[], string][] = [[['name'], 'name'], [['address'], 'address'], [['lat', 'lng'], 'location'], [['documents'], 'documents'], [['photo'], 'photo']];
    for (const [skip, field] of cases) {
      const res = await sendShop(cookie, shopForm({ skip }));
      expect(res.status, field).toBe(400);
      expect(res.body).toEqual({ code: 'P10', field });
    }
    expect(await rows()).toEqual([]);
    expect(await t.storedFiles()).toEqual([]);
  });

  it('[001-AC19] wrong or too large files are refused through the form too', async () => {
    const cookie = await ticket();
    const extra: Part[] = [['documents', pdf(), '3.pdf'], ['documents', pdf(), '4.pdf']];
    expect((await sendShop(cookie, shopForm({ extra }))).body).toEqual({ code: 'P11', field: 'documents' });
    const big: Part[] = [['documents', pdf(10 * 1024 * 1024 + 1), 'big.pdf']];
    expect((await sendShop(cookie, shopForm({ extra: big }))).body).toEqual({ code: 'P11', field: 'documents' });
    const bigPhoto = shopForm({ skip: ['photo'] });
    bigPhoto.append('photo', blob(jpeg(10 * 1024 * 1024 + 1)), 'big.jpg');
    expect((await sendShop(cookie, bigPhoto)).body).toEqual({ code: 'P12', field: 'photo' });
    expect(await t.storedFiles()).toEqual([]);
  });

  it('[001-AC20] [001-AC21] a document and a photo of exactly 10 MB are taken', async () => {
    const form = shopForm({ skip: ['photo'], extra: [['documents', pdf(10 * 1024 * 1024), 'full.pdf']] });
    form.append('photo', blob(jpeg(10 * 1024 * 1024)), 'full.jpg');
    expect((await sendShop(await ticket(), form)).status).toBe(201);
  });

  it('[001-AC23] a failed save leaves no request and no files', async () => {
    const cookie = await ticket();
    t.disk.failOnPut = 2;
    const res = await sendShop(cookie);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 'P28' });
    expect(await rows()).toEqual([]);
    expect(await t.storedFiles()).toEqual([]);
    expect((await sendShop(cookie)).status).toBe(201);
  });
});
