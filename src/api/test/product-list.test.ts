import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { givenProduct } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); });

const get = (path: string, cookie = firm.cookie) => t.request('GET', `/api/products${path}`, { cookie });
const names = async (q = '') => (await get(q && `?q=${encodeURIComponent(q)}`)).body.items.map((p: { name: string }) => p.name);
const mine = (change: Parameters<typeof givenProduct>[2] = {}) => givenProduct(t, firm.account.id, change);

describe('the catalogue of a firm', () => {
  it('[002-AC1] own products with their prices, newest first, hidden ones marked', async () => {
    const old = await mine({ name: 'Орд', boxPrice: 10000, piecesPerBox: 6, piecePrice: null, code: '4600', description: 'Хуб' });
    await mine({ name: 'Равған', hidden: true });
    const other = await t.signIn({ role: 'firm' });
    await givenProduct(t, other.account.id, { name: 'Бегона' });
    const res = await get('');
    expect(res.body.items.map((p: { name: string; hidden: boolean }) => [p.name, p.hidden])).toEqual([['Равған', true], ['Орд', false]]);
    expect(res.body.items[1]).toEqual({
      id: old.id, name: 'Орд', description: 'Хуб', code: '4600', photoId: old.photoId, boxPrice: 10000, piecesPerBox: 6, piecePrice: null,
      discount: null, hidden: false, createdAt: old.createdAt.toISOString(),
    });
  });

  it('[002-AC3] part of the name in any case, Tajik letters too, or the full code', async () => {
    await mine({ name: 'Равғани ҶУВОЗӢ', code: 'AB-123' });
    await mine({ name: 'Қанд 100%' });
    expect(await names('ғани ҷувозӣ')).toEqual(['Равғани ҶУВОЗӢ']);
    expect(await names('қАНД')).toEqual(['Қанд 100%']);
    expect(await names(' AB-123 ')).toEqual(['Равғани ҶУВОЗӢ']);
    expect(await names('AB-12')).toEqual([]);
    expect(await names('ab-123')).toEqual([]);
    expect(await names('%')).toEqual(['Қанд 100%']);
    expect(await names('_')).toEqual([]);
    expect(await names('  ')).toHaveLength(2);
  });

  it('[002-AC4] a scanned code leads to the own product only', async () => {
    const own = await mine({ code: '4600/1 ?' });
    const other = await t.signIn({ role: 'firm' });
    await givenProduct(t, other.account.id, { code: '999' });
    const find = async (code: string) => (await get(`/by-code?code=${encodeURIComponent(code)}`)).body;
    expect(await find('4600/1 ?')).toEqual({ id: own.id });
    expect(await find('999')).toEqual({ id: null });
    expect(await find('')).toEqual({ id: null });
  });

  it('[002-AC5] nothing found is an empty answer, not an error', async () => {
    const res = await get('?q=ҳеҷ');
    expect([res.status, res.body]).toEqual([200, { items: [] }]);
  });

  it('[002-AC19] a discount is shown until 24:00 in Dushanbe of its last day', async () => {
    const { id } = await mine({ boxPrice: 10000, piecesPerBox: 6, discountPrice: 9000, discountUntil: '2027-01-01' });
    // 13:00 in Dushanbe now; 23:59:59 is 10 h 59 min 59 s later.
    t.clock.advance((10 * 3600 + 59 * 60 + 59) * 1000);
    expect((await get(`/${id}`)).body.discount).toEqual({ price: 9000, until: '2027-01-01' });
    t.clock.advance(1000);
    expect((await get(`/${id}`)).body).toMatchObject({ discount: null, boxPrice: 10000 });
    expect((await get('')).body.items[0].discount).toBeNull();
  });

  it('[002-AC33] [002-AC35] a visitor, a shop and another firm get nothing; foreign and unknown are alike', async () => {
    const { id, photoId } = await mine({ code: '4600' });
    const [shop, other] = [await t.signIn({ role: 'shop' }), await t.signIn({ role: 'firm' })];
    const refusal = { status: 403, body: { code: 'P26' } };
    for (const path of ['', `/${id}`, '/by-code?code=4600']) {
      expect(await get(path, shop.cookie)).toMatchObject(refusal);
      expect((await t.request('GET', `/api/products${path}`)).status).toBe(401);
    }
    for (const path of [`/${id}`, '/00000000-0000-0000-0000-000000000000', '/not-an-id']) expect(await get(path, other.cookie)).toMatchObject(refusal);
    expect((await get('', other.cookie)).body).toEqual({ items: [] });
    // Since 003 a shop sees the picture of a visible product.
    expect(await t.request('GET', `/api/files/${photoId}`, { cookie: other.cookie })).toMatchObject(refusal);
  });
});
