import { randomUUID } from 'node:crypto';
import { asc } from 'drizzle-orm';
import { basketLines } from '../db/schema.js';
import { givenAccount, givenProduct } from './fixtures.js';
import type { TestApp } from './harness.js';

/** A shop that is signed in, an approved firm, and the calls of the basket. */
export async function basketOf(t: TestApp) {
  const shop = await t.signIn({ role: 'shop' });
  const firm = await givenAccount(t, { role: 'firm', status: 'approved', name: 'Орди Суғд' });
  const call = (method: string, path: string, body?: object, cookie = shop.cookie) => t.request(method, `/api/shop${path}`, { cookie, body });
  const product = (change: Parameters<typeof givenProduct>[2] = {}, firmId = firm.id) => givenProduct(t, firmId, change);
  const add = (productId: string, change: Record<string, unknown> = {}, cookie = shop.cookie) =>
    call('POST', '/lines', { key: randomUUID(), productId, unit: 'piece', quantity: 1, seenPrice: 1000, seenPieces: null, ...change }, cookie);
  const stored = () => t.db.select().from(basketLines).orderBy(asc(basketLines.createdAt), asc(basketLines.id));
  return { shop, firm, call, product, add, stored };
}
