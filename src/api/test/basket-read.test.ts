import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files, products } from '../db/schema.js';
import { basketOf } from './basket-kit.js';
import { givenAccount } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let b: Awaited<ReturnType<typeof basketOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); b = await basketOf(t); });

const basket = async (firmId = b.firm.id, cookie?: string) => (await b.call('GET', `/baskets/${firmId}`, undefined, cookie)).body;
const change = (id: string, values: Partial<typeof products.$inferInsert>) => t.db.update(products).set(values).where(eq(products.id, id));
const boxed = { boxPrice: 12000, piecesPerBox: 6, piecePrice: 2500 };
const box = (seenPrice = 12000, seenPieces = 6) => ({ unit: 'box', seenPrice, seenPieces });

describe('reading baskets', () => {
  it('[003-AC21] one basket per firm, with the number of lines and the sum, by the alphabet', async () => {
    const other = await givenAccount(t, { role: 'firm', status: 'approved', name: 'Ғалла' });
    const [one, two] = [await b.product(boxed), await b.product({}, other.id)];
    await b.add(one.id, { ...box(), quantity: 2 });
    await b.add(one.id, { quantity: 3, seenPrice: 2500 });
    await b.add(two.id, { quantity: 4 });
    const [logo] = await t.db.insert(files).values({ accountId: other.id, kind: 'logo', mime: 'image/webp', bytes: 1, storedName: randomUUID(), smallName: randomUUID(), originalName: 'l' }).returning();
    expect((await b.call('GET', '/baskets')).body).toEqual({ items: [
      { firm: { id: other.id, name: 'Ғалла', logoId: logo!.id }, lines: 1, total: 4000 },
      { firm: { id: b.firm.id, name: 'Орди Суғд', logoId: null }, lines: 2, total: 31500 },
    ] });
  });

  it('[003-AC22] no lines is not an error', async () => {
    expect((await b.call('GET', '/baskets')).body).toEqual({ items: [] });
  });

  it('[003-AC38] an empty basket of one firm while another has lines', async () => {
    const other = await givenAccount(t, { role: 'firm', status: 'approved' });
    await b.add((await b.product({}, other.id)).id);
    expect(await basket()).toEqual({ firm: { id: b.firm.id, name: 'Орди Суғд', logoId: null }, lines: [], total: 0, payments: ['cash', 'credit'] });
    for (const id of [randomUUID(), 'x', (await givenAccount(t, { role: 'firm' })).id]) {
      expect(await b.call('GET', `/baskets/${id}`)).toMatchObject({ status: 404, body: { code: 'P40' } });
    }
  });

  it('[003-AC23] every line with today’s price and sum, the discount counted, the sent price never', async () => {
    const one = await b.product({ ...boxed, discountPrice: 9900, discountUntil: '2027-01-01' });
    await b.add(one.id, { ...box(1), quantity: 3 });
    t.clock.advance(1000);
    await b.add(one.id, { quantity: 2, seenPrice: 1 });
    const read = await basket();
    expect(read.lines).toMatchObject([
      { unit: 'box', quantity: 3, name: one.name, oldPrice: 1, product: { id: one.id, photoId: one.photoId, price: 9900, sum: 29700, piecesPerBox: 6 } },
      { unit: 'piece', quantity: 2, oldPrice: 1, product: { price: 2500, sum: 5000, piecesPerBox: null } },
    ]);
    expect(read.total).toBe(34700);
  });

  it('[003-AC26] a changed price, also by the start and the end of a discount, is noticed until the line is added again', async () => {
    const one = await b.product(boxed);
    await b.add(one.id, box());
    expect((await basket()).lines[0]).not.toHaveProperty('oldPrice');
    await change(one.id, { discountPrice: 9900, discountUntil: '2027-01-01' });
    expect(await basket()).toMatchObject({ total: 9900, lines: [{ oldPrice: 12000, product: { price: 9900 } }] });
    // Reading it again keeps the notice.
    expect((await basket()).lines[0].oldPrice).toBe(12000);
    await b.add(one.id, box(9900));
    expect((await basket()).lines[0]).not.toHaveProperty('oldPrice');
    t.clock.advance(Date.parse('2027-01-01T19:00:00Z') - t.clock.now().getTime());
    expect(await basket()).toMatchObject({ lines: [{ oldPrice: 9900, product: { price: 12000 } }] });
  });

  it('[003-AC27] other pieces per box are noticed on box lines only', async () => {
    const one = await b.product(boxed);
    await b.add(one.id, box());
    t.clock.advance(1000);
    await b.add(one.id, { seenPrice: 2500 });
    await change(one.id, { piecesPerBox: 12 });
    const [first, second] = (await basket()).lines;
    expect(first).toMatchObject({ oldPieces: 6, product: { piecesPerBox: 12 } });
    expect(second).not.toHaveProperty('oldPieces');
  });

  it('[003-AC28] [003-AC29] a hidden, deleted or unpriced product stays without a sum, and counts again when it returns', async () => {
    const hidden = await b.product({ name: 'Чой' });
    const gone = await b.product({ name: 'Қанд' });
    const unpriced = await b.product({ name: 'Орд' });
    for (const p of [hidden, gone, unpriced]) { await b.add(p.id, { quantity: 2 }); t.clock.advance(1000); }
    await change(hidden.id, { hidden: true, name: 'Номи махфӣ' });
    await t.db.delete(products).where(eq(products.id, gone.id));
    await change(unpriced.id, { piecePrice: null, boxPrice: 100, piecesPerBox: 2 });
    const read = await basket();
    expect(read.lines.map((l: { name: string; quantity: number; product: unknown }) => [l.name, l.quantity, l.product])).toEqual([['Чой', 2, null], ['Қанд', 2, null], ['Орд', 2, null]]);
    expect(read.total).toBe(0);
    expect((await b.call('GET', '/baskets')).body.items[0]).toMatchObject({ lines: 3, total: 0 });
    expect(JSON.stringify(read)).not.toContain('махфӣ');
    await change(hidden.id, { hidden: false, piecePrice: 1100 });
    expect(await basket()).toMatchObject({ total: 2200, lines: [{ name: 'Номи махфӣ', quantity: 2, oldPrice: 1000, product: { price: 1100 } }, {}, {}] });
  });

  it('[003-AC28] a product that is gone keeps the name the shop last saw', async () => {
    const one = await b.product({ name: 'Чой' });
    await b.add(one.id);
    await change(one.id, { name: 'Чойи кабуд' });
    expect((await basket()).lines[0].name).toBe('Чойи кабуд');
    await change(one.id, { hidden: true });
    expect((await basket()).lines[0].name).toBe('Чойи кабуд');
  });

  it('[003-AC30] the same baskets in a new session, and only one’s own', async () => {
    const one = await b.product();
    await b.add(one.id, { quantity: 7 });
    const stranger = (await t.signIn({ role: 'shop' })).cookie;
    expect((await basket(b.firm.id, stranger)).lines).toEqual([]);
    expect((await b.call('GET', '/baskets', undefined, stranger)).body).toEqual({ items: [] });
    expect((await b.call('GET', '/baskets')).body.items).toMatchObject([{ lines: 1, total: 7000 }]);
  });
});
