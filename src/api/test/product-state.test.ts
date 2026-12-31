import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files, products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { addProduct } from './product-kit.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); });

const make = async (change: Record<string, string> = {}) => (await addProduct(t, firm.cookie, change)).body.id as string;
const hide = (id: string, hidden: unknown, cookie = firm.cookie) => t.request('PUT', `/api/products/${id}/hidden`, { cookie, body: { hidden } });
const remove = (id: string, cookie = firm.cookie) => t.request('DELETE', `/api/products/${id}`, { cookie });
const rows = () => t.db.select().from(products);

describe('hide, show and delete', () => {
  it('[002-AC24] [002-AC25] hidden and shown again, with all its data', async () => {
    const id = await make({ code: '1', boxPrice: '100', piecesPerBox: '6', discountPrice: '90', discountUntil: '2027-01-05' });
    const [before] = await rows();
    expect((await hide(id, true)).status).toBe(200);
    expect(await rows()).toEqual([{ ...before, hidden: true }]);
    await hide(id, false);
    expect(await rows()).toEqual([before]);
    expect((await hide(id, 'yes')).status).toBe(400);
  });

  it('[002-AC27] the product and its pictures are gone and the code is free', async () => {
    const id = await make({ code: '4600' });
    expect((await remove(id)).status).toBe(200);
    expect(await rows()).toEqual([]);
    expect(await t.db.select().from(files)).toEqual([]);
    expect(await t.storedFiles()).toEqual([]);
    expect((await addProduct(t, firm.cookie, { code: '4600' })).status).toBe(201);
  });

  it('[002-AC27] a picture that cannot be removed from the disk does not turn a deletion into a failure', async () => {
    const id = await make();
    t.disk.keeps = await t.storedFiles();
    expect((await remove(id)).status).toBe(200);
    expect(await rows()).toEqual([]);
  });

  it('[002-AC34] [002-AC35] only the firm itself; a foreign or deleted product is answered alike', async () => {
    const id = await make();
    const [shop, admin, other] = [await t.signIn({ role: 'shop' }), await t.signIn({ role: 'admin' }), await t.signIn({ role: 'firm' })];
    const refusal = { status: 403, body: { code: 'P26' } };
    for (const cookie of [shop.cookie, admin.cookie, other.cookie]) {
      expect(await hide(id, true, cookie)).toMatchObject(refusal);
      expect(await remove(id, cookie)).toMatchObject(refusal);
    }
    expect(await rows()).toEqual([expect.objectContaining({ id, hidden: false })]);
    await remove(id);
    for (const answer of [await hide(id, true), await remove(id)]) expect(answer).toMatchObject(refusal);
  });
});
