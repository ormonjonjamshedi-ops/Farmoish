import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files, products } from '../db/schema.js';
import { givenFile } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';
import { ordersOf } from './order-kit.js';
import { addProduct, editProduct, realPicture } from './product-kit.js';

let t: TestApp;
let o: Awaited<ReturnType<typeof ordersOf>>;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); o = await ordersOf(t); firm = await t.signIn({ role: 'firm' }); });

/** A product with real pictures, sent by the shop to its firm. */
async function sent() {
  const { body: { id } } = await addProduct(t, firm.cookie, { code: '4600' });
  await o.add(id);
  const [line] = (await o.call('GET', `/baskets/${firm.account.id}`)).body.lines;
  const order = await o.call('POST', '/orders', { key: randomUUID(), firmId: firm.account.id, payment: 'cash', seen: [{ id: line.id, quantity: 1, price: 1250, pieces: null }] });
  const [product] = await t.db.select().from(products).where(eq(products.id, id));
  return { orderId: order.body.id as string, productId: id as string, photoId: product!.photoId };
}
const order = async (id: string) => (await t.request('GET', `/api/shop/orders/${id}`, { cookie: o.shop.cookie })).body;
const file = (id: string, cookie: string) => t.request('GET', `/api/files/${id}?size=small`, { cookie });

describe('the copy survives the product', () => {
  it('[004-AC17] changed, hidden, with a new photo and deleted: the order and its picture stay', async () => {
    const s = await sent();
    const before = await order(s.orderId);
    expect(before.lines[0]).toMatchObject({ name: 'Равған 5 л', code: '4600', price: 1250, photoId: s.photoId });
    await editProduct(t, firm.cookie, s.productId, { name: 'Дигар', code: '1', piecePrice: '99' }, await realPicture());
    await t.request('PUT', `/api/products/${s.productId}/hidden`, { cookie: firm.cookie, body: { hidden: true } });
    for (const cookie of [o.shop.cookie, firm.cookie]) expect((await file(s.photoId, cookie)).status).toBe(200);
    expect((await t.request('DELETE', `/api/products/${s.productId}`, { cookie: firm.cookie })).status).toBe(200);
    expect(await order(s.orderId)).toEqual(before);
    for (const cookie of [o.shop.cookie, firm.cookie]) expect((await file(s.photoId, cookie)).status).toBe(200);
    // Only the ordered picture is left, with its two sizes.
    expect(await t.db.select().from(files)).toMatchObject([{ id: s.photoId }]);
    expect(await t.storedFiles()).toHaveLength(2);
  });

  it('[004-AC61] an ordered picture opens for its two sides only', async () => {
    const s = await sent();
    await t.request('DELETE', `/api/products/${s.productId}`, { cookie: firm.cookie });
    const otherShop = (await t.signIn({ role: 'shop' })).cookie;
    const otherFirm = (await t.signIn({ role: 'firm' })).cookie;
    for (const cookie of [otherShop, otherFirm]) expect(await file(s.photoId, cookie)).toMatchObject({ status: 403, body: { code: 'P26' } });
  });

  it("[004-AC61] a firm sees the photo of a shop that ordered from it, and no documents of any shop", async () => {
    const photo = await givenFile(t, o.shop.account.id, 'photo', randomUUID());
    const document = await givenFile(t, o.shop.account.id, 'document', randomUUID());
    expect((await file(photo.id, firm.cookie)).status).toBe(403);
    await sent();
    // The shop's files are not on the disk in this test: «not refused» is what is checked.
    expect((await file(photo.id, firm.cookie)).status).not.toBe(403);
    expect((await file(document.id, firm.cookie)).status).toBe(403);
    expect((await file(photo.id, (await t.signIn({ role: 'firm' })).cookie)).status).toBe(403);
  });
});
