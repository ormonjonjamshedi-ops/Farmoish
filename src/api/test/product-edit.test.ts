import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files, products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { addProduct, editProduct, realPicture } from './product-kit.js';
import { pdf } from './samples.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); });

const TODAY = '2027-01-01';
const box = { boxPrice: '100', piecesPerBox: '6', piecePrice: '' };
const discounted = { ...box, discountPrice: '90', discountUntil: TODAY };
const make = async (change: Record<string, string> = {}) => (await addProduct(t, firm.cookie, change)).body.id as string;
const edit = (id: string, change: Record<string, string> = {}, photo: Buffer | null = null) => editProduct(t, firm.cookie, id, change, photo);
const row = async (id: string) => (await t.db.select().from(products).where(eq(products.id, id)))[0]!;

describe('editing a product', () => {
  it('[002-AC9] new data replaces the old, the photo stays unless a new one is sent', async () => {
    const id = await make({ code: '1' });
    const before = await row(id);
    const res = await edit(id, { name: 'Номи нав', piecePrice: '15', code: '1' });
    expect([res.status, res.body]).toEqual([200, { id }]);
    expect(await row(id)).toMatchObject({ name: 'Номи нав', piecePrice: 1500, code: '1', photoId: before.photoId, createdAt: before.createdAt });
    const old = await t.storedFiles();
    await edit(id, {}, await realPicture());
    expect((await row(id)).photoId).not.toBe(before.photoId);
    expect(await t.db.select().from(files)).toHaveLength(1);
    const now = await t.storedFiles();
    expect(now).toHaveLength(2);
    expect(now.filter((name) => old.includes(name))).toEqual([]);
  });

  it('[002-AC15] a code of another product is refused, the own one is not', async () => {
    const first = await make({ code: '1', name: 'Орд' });
    const second = await make({ code: '2' });
    const res = await edit(second, { code: '1' });
    expect([res.status, res.body]).toEqual([409, { code: 'P29', field: 'code', params: { name: 'Орд' }, productId: first }]);
    expect((await row(second)).code).toBe('2');
  });

  it('[002-AC17] a refused or failed save keeps the earlier product and photo', async () => {
    const id = await make();
    const [before, stored] = [await row(id), await t.storedFiles()];
    expect((await edit(id, { piecePrice: 'x' })).body.code).toBe('P33');
    expect((await edit(id, {}, pdf())).body.code).toBe('P12');
    t.disk.failOnPut = 2;
    expect((await edit(id, { name: 'Дигар' }, await realPicture())).body).toEqual({ code: 'P28' });
    expect(await row(id)).toEqual(before);
    expect(await t.storedFiles()).toEqual(stored);
  });

  it('[002-AC9] a new photo stays when the earlier one cannot be removed from the disk', async () => {
    const id = await make();
    const old = await row(id);
    t.disk.keeps = await t.storedFiles();
    expect((await edit(id, {}, await realPicture())).status).toBe(200);
    const { photoId } = (await row(id))!;
    expect(photoId).not.toBe(old!.photoId);
    for (const size of ['', '?size=small']) expect((await t.request('GET', `/api/files/${photoId}${size}`, { cookie: firm.cookie })).status).toBe(200);
  });

  it('[002-AC20] an active discount is removed at once when the fields are emptied', async () => {
    const id = await make(discounted);
    await edit(id, box);
    expect(await row(id)).toMatchObject({ discountPrice: null, discountUntil: null, boxPrice: 10000 });
  });

  it('[002-AC21] changing only the box price below an active discount is refused', async () => {
    const id = await make(discounted);
    const res = await edit(id, { ...discounted, boxPrice: '80' });
    expect(res.body).toEqual({ code: 'P35', field: 'discountPrice' });
    expect((await row(id)).boxPrice).toBe(10000);
  });

  it('[002-AC39] an ended discount does not stop a save, also when the form was opened before midnight', async () => {
    const id = await make(discounted);
    t.clock.advance(24 * 3600_000);
    expect((await edit(id, { ...discounted, boxPrice: '80' })).status).toBe(200);
    expect(await row(id)).toMatchObject({ boxPrice: 8000, discountPrice: null, discountUntil: null });
    // A new discount with a past day is still refused.
    expect((await edit(id, { ...box, discountPrice: '50', discountUntil: TODAY })).body.code).toBe('P36');
  });

  it('[002-AC35] another firm, a deleted or unknown product: P26 and nothing changes', async () => {
    const id = await make();
    const before = await row(id);
    const other = await t.signIn({ role: 'firm' });
    for (const [cookie, target] of [[other.cookie, id], [firm.cookie, '00000000-0000-0000-0000-000000000000'], [firm.cookie, 'x']] as const) {
      expect(await editProduct(t, cookie, target, { name: 'Бегона' })).toMatchObject({ status: 403, body: { code: 'P26' } });
    }
    expect(await row(id)).toEqual(before);
    expect(await t.db.select().from(products)).toHaveLength(1);
  });
});
