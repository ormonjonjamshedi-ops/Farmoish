import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files, products } from '../db/schema.js';
import { givenAccount } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';
import { randomUUID } from 'node:crypto';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const firm = (status: 'approved' | 'pending') => givenAccount(t, { role: 'firm', status });
const file = async (accountId: string, kind: 'product' | 'logo' | 'document' | 'photo') => {
  const [storedName, smallName] = [await t.files.put(Buffer.from('large')), await t.files.put(Buffer.from('small'))];
  return (await t.db.insert(files).values({ accountId, kind, mime: 'image/webp', bytes: 5, storedName, smallName, originalName: 'x.webp' }).returning())[0]!.id;
};
const product = async (firmId: string, hidden = false) => {
  const photoId = await file(firmId, 'product');
  await t.db.insert(products).values({ firmId, formKey: randomUUID(), name: 'Мол', photoId, piecePrice: 100, hidden, createdAt: t.clock.now() });
  return photoId;
};

describe('pictures for a shop', () => {
  it('[003-AC34] a shop gets the photo of a visible product and the logo of an approved firm, both sizes', async () => {
    const shop = (await t.signIn({ role: 'shop' })).cookie;
    const one = await firm('approved');
    for (const id of [await product(one.id), await file(one.id, 'logo')]) {
      for (const [query, body] of [['', 'large'], ['?size=small', 'small']] as const) {
        expect(await t.request('GET', `/api/files/${id}${query}`, { cookie: shop }), query).toMatchObject({ status: 200, body });
      }
    }
  });

  it('[003-AC34] nothing of a hidden product, a firm not approved, or another shop', async () => {
    const shop = (await t.signIn({ role: 'shop' })).cookie;
    const one = await firm('approved');
    const pending = await firm('pending');
    const otherShop = await givenAccount(t, { role: 'shop', status: 'approved' });
    const ids = [
      await product(one.id, true), await product(pending.id), await file(pending.id, 'logo'), await file(one.id, 'document'),
      // A photo no product uses, and another shop's own photo and document.
      await file(one.id, 'product'), await file(otherShop.id, 'photo'), await file(otherShop.id, 'document'),
    ];
    for (const id of ids) {
      for (const query of ['', '?size=small']) expect(await t.request('GET', `/api/files/${id}${query}`, { cookie: shop })).toMatchObject({ status: 403, body: { code: 'P26' } });
    }
  });

  it('[003-AC34] a visitor and another firm still get nothing', async () => {
    const one = await firm('approved');
    const id = await product(one.id);
    const other = (await t.signIn({ role: 'firm' })).cookie;
    expect((await t.request('GET', `/api/files/${id}`)).status).toBe(401);
    expect((await t.request('GET', `/api/files/${id}`, { cookie: other })).status).toBe(403);
  });
});
