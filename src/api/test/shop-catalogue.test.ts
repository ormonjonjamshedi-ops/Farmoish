import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files } from '../db/schema.js';
import { givenAccount, givenProduct } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let shop: string;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); shop = (await t.signIn({ role: 'shop' })).cookie; });

const firm = (name: string, change: Parameters<typeof givenAccount>[1] = {}) => givenAccount(t, { role: 'firm', status: 'approved', name, ...change });
const get = (path: string) => t.request('GET', `/api/shop${path}`, { cookie: shop });
const names = (reply: { body: { items: { name: string }[] } }) => reply.body.items.map((item) => item.name);
const logoOf = async (accountId: string) =>
  (await t.db.insert(files).values({ accountId, kind: 'logo', mime: 'image/webp', bytes: 10, storedName: randomUUID(), smallName: randomUUID(), originalName: 'logo.webp' }).returning())[0]!.id;

describe('firms for a shop', () => {
  it('[003-AC1] approved firms only, also without products, in the Tajik alphabet', async () => {
    for (const name of ['Ҷаҳон', 'Чой', 'Ҳисор', 'Хатлон', 'Қанд', 'Комрон', 'Ғалла', 'Гул']) await firm(name);
    await firm('Интизор', { status: 'pending' });
    await firm('Радшуда', { status: 'rejected' });
    await givenAccount(t, { role: 'shop', status: 'approved', name: 'Мағоза' });
    const list = await get('/firms');
    expect(list.status).toBe(200);
    expect(names(list)).toEqual(['Гул', 'Ғалла', 'Комрон', 'Қанд', 'Хатлон', 'Ҳисор', 'Чой', 'Ҷаҳон']);
  });

  it('[003-AC1] a firm has its logo or none, and nothing else but its name', async () => {
    const one = await firm('А');
    const two = await firm('Б');
    const logoId = await logoOf(one.id);
    expect((await get('/firms')).body.items).toEqual([{ id: one.id, name: 'А', logoId }, { id: two.id, name: 'Б', logoId: null }]);
  });

  it('[003-AC2] part of the name in any case, Tajik letters too', async () => {
    await firm('Ширинии Ҳисор');
    await firm('Орди 50% Суғд');
    expect(names(await get(`/firms?q=${encodeURIComponent('ҲИСОР')}`))).toEqual(['Ширинии Ҳисор']);
    expect(names(await get(`/firms?q=${encodeURIComponent('%')}`))).toEqual(['Орди 50% Суғд']);
    expect(names(await get(`/firms?q=${encodeURIComponent('нест')}`))).toEqual([]);
  });

  it('[003-AC4] no firms is not an error', async () => {
    expect((await get('/firms')).body).toEqual({ items: [] });
  });
});

describe('a firm for a shop', () => {
  it('[003-AC6] name, logo, phone and visible products, newest first', async () => {
    const one = await firm('Орди Суғд', { size: 'large', smsState: 'sent' });
    const logoId = await logoOf(one.id);
    await givenProduct(t, one.id, { name: 'Кӯҳна', code: '1' });
    await givenProduct(t, one.id, { name: 'Пинҳон', hidden: true });
    const newest = await givenProduct(t, one.id, { name: 'Нав', boxPrice: 12000, piecesPerBox: 6, piecePrice: 2500 });
    await givenProduct(t, (await firm('Дигар')).id, { name: 'Бегона' });
    const page = await get(`/firms/${one.id}`);
    expect(page.status).toBe(200);
    expect(page.body.firm).toEqual({ id: one.id, name: 'Орди Суғд', logoId, phone: one.phone });
    expect(names(page)).toEqual(['Нав', 'Кӯҳна']);
    expect(page.body.items[0]).toEqual({ id: newest.id, name: 'Нав', description: '', code: null, photoId: newest.photoId, boxPrice: 12000, piecesPerBox: 6, piecePrice: 2500, discount: null });
  });

  it('[003-AC7] a discount is sent until 24:00 of its last day in Dushanbe, not a second later', async () => {
    const one = await firm('Ф');
    const product = await givenProduct(t, one.id, { boxPrice: 12000, piecesPerBox: 6, discountPrice: 9900, discountUntil: '2027-01-01' });
    t.clock.advance(Date.parse('2027-01-01T18:59:59Z') - t.clock.now().getTime());
    expect((await get(`/firms/${one.id}`)).body.items[0].discount).toEqual({ price: 9900, until: '2027-01-01' });
    expect((await get(`/products/${product.id}`)).body.product.discount).toEqual({ price: 9900, until: '2027-01-01' });
    t.clock.advance(1000);
    expect((await get(`/firms/${one.id}`)).body.items[0].discount).toBeNull();
    expect((await get(`/products/${product.id}`)).body.product.discount).toBeNull();
  });

  it('[003-AC8] a firm with only hidden products shows itself and nothing else', async () => {
    const one = await firm('Ф');
    await givenProduct(t, one.id, { hidden: true });
    const page = await get(`/firms/${one.id}`);
    expect(page.body.firm.name).toBe('Ф');
    expect(page.body.items).toEqual([]);
  });

  it('[003-AC9] all data of a product, with its firm and what is in the basket', async () => {
    const one = await firm('Ф');
    const product = await givenProduct(t, one.id, { name: 'Чой', description: 'Сабз', code: '46', piecePrice: 500 });
    const page = await get(`/products/${product.id}`);
    expect(page.body).toEqual({
      product: { id: product.id, name: 'Чой', description: 'Сабз', code: '46', photoId: product.photoId, boxPrice: null, piecesPerBox: null, piecePrice: 500, discount: null },
      firm: { id: one.id, name: 'Ф', logoId: null }, inBasket: { box: 0, piece: 0 },
    });
  });

  it('[003-AC10] part of the name or the full code, in this firm only', async () => {
    const one = await firm('Ф');
    await givenProduct(t, one.id, { name: 'Равғани офтобпараст', code: '4600682000013' });
    await givenProduct(t, one.id, { name: 'Чойи сабз', code: 'AB-1' });
    await givenProduct(t, one.id, { name: 'Равғани пинҳон', hidden: true });
    await givenProduct(t, (await firm('Дигар')).id, { name: 'Равғани бегона' });
    const find = async (q: string) => names(await get(`/firms/${one.id}?q=${encodeURIComponent(q)}`));
    expect(await find('РАВҒАН')).toEqual(['Равғани офтобпараст']);
    expect(await find('4600682000013')).toEqual(['Равғани офтобпараст']);
    expect(await find('46006820000')).toEqual([]);
    expect(await find('ab-1')).toEqual([]);
  });

  it('[003-AC11] [003-AC12] a code leads to the visible product of this firm only', async () => {
    const one = await firm('Ф');
    const other = await firm('Д');
    const mine = await givenProduct(t, one.id, { code: '111' });
    await givenProduct(t, one.id, { code: '222', hidden: true });
    await givenProduct(t, other.id, { code: '333' });
    const find = async (code: string) => (await get(`/firms/${one.id}/by-code?code=${code}`)).body;
    expect(await find('111')).toEqual({ id: mine.id });
    for (const code of ['222', '333', '444', '']) expect(await find(code), code).toEqual({ id: null });
  });

  it('[003-AC14] [003-AC12] a product that is not visible is answered like one that never was', async () => {
    const one = await firm('Ф');
    const hidden = await givenProduct(t, one.id, { hidden: true });
    const pending = await givenProduct(t, (await firm('Интизор', { status: 'pending' })).id);
    for (const id of [hidden.id, pending.id, randomUUID(), 'x']) {
      const reply = await get(`/products/${id}`);
      expect(reply.status, id).toBe(404);
      expect(reply.body).toEqual({ code: 'P31' });
    }
  });

  it('[003-AC35] a firm that is not approved or does not exist is P40', async () => {
    const pending = await firm('Интизор', { status: 'pending' });
    const rejected = await firm('Радшуда', { status: 'rejected' });
    const otherShop = await givenAccount(t, { role: 'shop', status: 'approved' });
    for (const id of [pending.id, rejected.id, otherShop.id, randomUUID(), 'x']) {
      for (const path of [`/firms/${id}`, `/firms/${id}/by-code?code=1`]) {
        const reply = await get(path);
        expect(reply.status, path).toBe(404);
        expect(reply.body).toEqual({ code: 'P40' });
      }
    }
  });
});
