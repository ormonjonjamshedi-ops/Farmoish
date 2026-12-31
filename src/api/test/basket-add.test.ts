import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { basketAdds, products } from '../db/schema.js';
import { basketOf } from './basket-kit.js';
import { givenAccount } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let b: Awaited<ReturnType<typeof basketOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); b = await basketOf(t); });

describe('adding to the basket', () => {
  it('[003-AC15] goes into the basket of its firm, the others stay', async () => {
    const one = await b.product();
    const other = await givenAccount(t, { role: 'firm', status: 'approved' });
    const two = await b.product({}, other.id);
    expect(await b.add(one.id, { quantity: 2 })).toMatchObject({ status: 201, body: { quantity: 2 } });
    t.clock.advance(1000);
    await b.add(two.id, { quantity: '1 000' });
    expect(await b.stored()).toMatchObject([
      { shopId: b.shop.account.id, firmId: b.firm.id, productId: one.id, unit: 'piece', quantity: 2, seenPrice: 1000, name: one.name },
      { firmId: other.id, productId: two.id, quantity: 1000 },
    ]);
  });

  it('[003-AC16] a unit without a price is refused', async () => {
    const one = await b.product();
    expect(await b.add(one.id, { unit: 'box' })).toMatchObject({ status: 409, body: { code: 'P41' } });
    expect(await b.stored()).toEqual([]);
  });

  it('[003-AC36] no unit, or a unit that does not exist, adds nothing', async () => {
    const one = await b.product();
    for (const unit of [undefined, '', 'kg']) expect(await b.add(one.id, { unit })).toMatchObject({ status: 400, body: { code: 'P46' } });
    expect(await b.stored()).toEqual([]);
  });

  it('[003-AC17] the same unit adds up, also at the same moment; the other unit is a line of its own', async () => {
    const one = await b.product({ boxPrice: 12000, piecesPerBox: 6 });
    await b.add(one.id, { quantity: 2 });
    const both = await Promise.all([b.add(one.id, { quantity: 3 }), b.add(one.id, { quantity: 4 })]);
    expect(both.map((r) => r.status)).toEqual([201, 201]);
    // The clock is pretended: without this both lines are of one moment and have no order.
    t.clock.advance(1000);
    await b.add(one.id, { unit: 'box', quantity: 5, seenPrice: 12000, seenPieces: 6 });
    expect((await b.stored()).map((l) => [l.unit, l.quantity, l.seenPieces])).toEqual([['piece', 9, null], ['box', 5, 6]]);
  });

  it('[003-AC18] a wrong quantity changes nothing', async () => {
    const one = await b.product();
    for (const quantity of [undefined, '', 0, -1, 1.5, 10_001, 'ду']) {
      expect(await b.add(one.id, { quantity }), String(quantity)).toMatchObject({ status: 400, body: { code: 'P44' } });
    }
    expect(await b.stored()).toEqual([]);
  });

  it('[003-AC37] over 10 000 together changes nothing and says how much there is', async () => {
    const one = await b.product();
    await b.add(one.id, { quantity: 9999 });
    expect(await b.add(one.id, { quantity: 2 })).toMatchObject({ status: 409, body: { code: 'P47', params: { count: '9999' } } });
    expect((await b.stored())[0]!.quantity).toBe(9999);
    expect((await b.add(one.id, { quantity: 1 })).body).toEqual({ quantity: 10_000 });
  });

  it('[003-AC19] one key counts once, also at the same moment; a new key adds again', async () => {
    const one = await b.product();
    const key = randomUUID();
    const twice = await Promise.all([b.add(one.id, { key, quantity: 2 }), b.add(one.id, { key, quantity: 2 })]);
    expect(twice.map((r) => r.body)).toEqual([{ quantity: 2 }, { quantity: 2 }]);
    expect((await b.add(one.id, { key, quantity: 2 })).body).toEqual({ quantity: 2 });
    expect((await b.add(one.id, { quantity: 2 })).body).toEqual({ quantity: 4 });
  });

  it('[003-AC19] a refused add does not use up its key, and old keys are dropped', async () => {
    const one = await b.product();
    const key = randomUUID();
    await b.add(one.id, { key, quantity: 0 });
    expect((await b.add(one.id, { key })).body).toEqual({ quantity: 1 });
    t.clock.advance(25 * 3600_000);
    await b.add(one.id);
    expect(await t.db.select().from(basketAdds)).toHaveLength(1);
  });

  it('[003-AC20] a product hidden, deleted or without this price meanwhile is not added', async () => {
    const hidden = await b.product({ hidden: true });
    const pending = await b.product({}, (await givenAccount(t, { role: 'firm', status: 'pending' })).id);
    const noPrice = await b.product({ piecePrice: 1000 });
    await t.db.update(products).set({ piecePrice: null, boxPrice: 500, piecesPerBox: 2 }).where(eq(products.id, noPrice.id));
    for (const id of [hidden.id, pending.id, noPrice.id, randomUUID(), 'x']) {
      expect(await b.add(id), id).toMatchObject({ status: 409, body: { code: 'P41' } });
    }
    expect(await b.stored()).toEqual([]);
  });
});
