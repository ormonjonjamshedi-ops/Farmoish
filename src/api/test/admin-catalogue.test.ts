import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { givenAccount, givenProduct } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';
import { addProduct, editProduct } from './product-kit.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
let admin: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); admin = await t.signIn({ role: 'admin' }); });

const see = (id: string, cookie = admin.cookie) => t.request('GET', `/api/admin/accounts/${id}/products`, { cookie });

describe('the admin and a firm’s catalogue', () => {
  it('[002-AC31] all products, hidden ones too, with all data and the discount', async () => {
    await givenProduct(t, firm.account.id, { name: 'Орд', code: '4600', description: 'Хуб', boxPrice: 10000, piecesPerBox: 6, discountPrice: 9000, discountUntil: '2027-01-05' });
    await givenProduct(t, firm.account.id, { name: 'Равған', hidden: true });
    const res = await see(firm.account.id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual((await t.request('GET', '/api/products', { cookie: firm.cookie })).body);
    expect(res.body.items[1]).toMatchObject({ name: 'Орд', discount: { price: 9000, until: '2027-01-05' }, boxPrice: 10000 });
    expect((await t.request('GET', `/api/files/${res.body.items[0].photoId}`, { cookie: admin.cookie })).status).not.toBe(403);
  });

  it('[002-AC9] the admin sees a change of the firm at once', async () => {
    const { id } = (await addProduct(t, firm.cookie)).body;
    await editProduct(t, firm.cookie, id, { name: 'Номи нав' });
    expect((await see(firm.account.id)).body.items).toEqual([expect.objectContaining({ name: 'Номи нав' })]);
  });

  it('[002-AC32] an empty catalogue is not an error', async () => {
    expect(await see(firm.account.id)).toMatchObject({ status: 200, body: { items: [] } });
  });

  it('[002-AC34] only the admin, only an approved firm, and nothing can be changed', async () => {
    const refusal = { status: 403, body: { code: 'P26' } };
    const [shop, pending] = [await t.signIn({ role: 'shop' }), await givenAccount(t, { role: 'firm' })];
    for (const id of [shop.account.id, pending.id, admin.account.id, '00000000-0000-0000-0000-000000000000', 'x']) expect(await see(id)).toMatchObject(refusal);
    for (const cookie of [shop.cookie, firm.cookie]) expect(await see(firm.account.id, cookie)).toMatchObject(refusal);
    expect((await t.request('POST', `/api/admin/accounts/${firm.account.id}/products`, { cookie: admin.cookie, body: {} })).status).toBe(403);
  });
});
