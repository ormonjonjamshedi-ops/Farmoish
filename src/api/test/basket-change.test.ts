import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { products } from '../db/schema.js';
import { basketOf } from './basket-kit.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let b: Awaited<ReturnType<typeof basketOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); b = await basketOf(t); });

const change = (id: string, body: object, cookie?: string) => b.call('PUT', `/lines/${id}`, { seenPrice: 1000, seenPieces: null, ...body }, cookie);
const remove = (id: string, cookie?: string) => b.call('DELETE', `/lines/${id}`, undefined, cookie);
const oneLine = async (values: Parameters<typeof b.product>[0] = {}) => {
  const product = await b.product(values);
  await b.add(product.id, { quantity: 2 });
  return { product, id: (await b.stored())[0]!.id };
};
const set = (id: string, values: Partial<typeof products.$inferInsert>) => t.db.update(products).set(values).where(eq(products.id, id));

describe('changing a basket', () => {
  it('[003-AC24] a new quantity gives new sums and ends the price notice', async () => {
    const { product, id } = await oneLine();
    await set(product.id, { piecePrice: 1500 });
    const reply = await change(id, { quantity: '5', seenPrice: 1500 });
    expect(reply).toMatchObject({ status: 200, body: { total: 7500, lines: [{ id, quantity: 5, product: { sum: 7500 } }] } });
    expect(reply.body.lines[0]).not.toHaveProperty('oldPrice');
  });

  it('[003-AC24] changed on a page with the old price, the notice stays', async () => {
    const { product, id } = await oneLine();
    await set(product.id, { piecePrice: 1500 });
    expect((await change(id, { quantity: 3, seenPrice: 1000 })).body.lines[0]).toMatchObject({ oldPrice: 1000, product: { price: 1500 } });
  });

  it('[003-AC18] a wrong quantity changes nothing', async () => {
    const { id } = await oneLine();
    for (const quantity of ['', 0, 10_001, 'x']) expect(await change(id, { quantity })).toMatchObject({ status: 400, body: { code: 'P44' } });
    expect((await b.stored())[0]!.quantity).toBe(2);
  });

  it('[003-AC25] a removed line is gone, the last one ends the basket, removing again is done', async () => {
    const { id } = await oneLine();
    expect(await remove(id)).toMatchObject({ status: 200, body: {} });
    expect((await b.call('GET', '/baskets')).body).toEqual({ items: [] });
    expect((await remove(id)).status).toBe(200);
  });

  it('[003-AC39] hidden, without this price or removed elsewhere: nothing is kept', async () => {
    const { product, id } = await oneLine({ piecePrice: 1000, boxPrice: 500, piecesPerBox: 2 });
    for (const values of [{ hidden: true }, { hidden: false, piecePrice: null }]) {
      await set(product.id, values);
      expect(await change(id, { quantity: 9 })).toMatchObject({ status: 409, body: { code: 'P41' } });
    }
    expect((await b.stored())[0]!.quantity).toBe(2);
    await remove(id);
    expect(await change(id, { quantity: 9 })).toMatchObject({ status: 409, body: { code: 'P41' } });
    expect(await change('x', { quantity: 9 })).toMatchObject({ status: 409, body: { code: 'P41' } });
    expect(await b.stored()).toEqual([]);
  });

  it('[003-AC33] a line of another shop is refused and nothing changes', async () => {
    const { id } = await oneLine();
    const stranger = (await t.signIn({ role: 'shop' })).cookie;
    for (const reply of [await change(id, { quantity: 9 }, stranger), await remove(id, stranger)]) {
      expect(reply).toMatchObject({ status: 403, body: { code: 'P26' } });
    }
    expect((await b.stored())[0]!.quantity).toBe(2);
    // There is no route that takes another shop's id.
    expect((await b.call('GET', `/baskets/${b.firm.id}?shopId=${b.shop.account.id}`, undefined, stranger)).body.lines).toEqual([]);
  });

  it('[003-AC31] a change that fails leaves the basket as it was', async () => {
    const { id } = await oneLine();
    await t.db.execute(sql`alter table basket_lines add constraint fail_for_test check (quantity < 5)`);
    try {
      expect(await change(id, { quantity: 9 })).toMatchObject({ status: 500, body: { code: 'P28' } });
      expect((await b.add((await b.product()).id, { key: randomUUID(), quantity: 9 })).status).toBe(500);
    } finally {
      await t.db.execute(sql`alter table basket_lines drop constraint fail_for_test`);
    }
    expect((await b.stored()).map((l) => l.quantity)).toEqual([2]);
  });
});
