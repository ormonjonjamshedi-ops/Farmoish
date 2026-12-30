import { MAX_FILE_BYTES } from '@farmoish/contracts';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files, products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { addProduct } from './product-kit.js';
import { jpeg, pdf } from './samples.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); });

// The clock of the tests stands at 2027-01-01, 13:00 in Dushanbe.
const TODAY = '2027-01-01';
const add = (change: Record<string, string> = {}, photo?: Buffer | null) => addProduct(t, firm.cookie, change, photo);
const rows = () => t.db.select().from(products);
const nothingSaved = async () => {
  expect(await rows()).toEqual([]);
  expect(await t.db.select().from(files)).toEqual([]);
  expect(await t.storedFiles()).toEqual([]);
};
const refused = async (change: Record<string, string>, code: string, field: string, extra: object = {}, photo?: Buffer | null) => {
  const res = await add(change, photo);
  expect([res.status, res.body]).toEqual([400, { code, field, ...extra }]);
  await nothingSaved();
};
const box = { boxPrice: '100', piecesPerBox: '6', piecePrice: '' };

describe('adding a product', () => {
  it('[002-AC6] saved with a photo, a name and one price, in the catalogue at once', async () => {
    const res = await add();
    expect(res.status).toBe(201);
    expect(await rows()).toEqual([expect.objectContaining({ id: res.body.id, firmId: firm.account.id, name: 'Равған 5 л', code: null, piecePrice: 1250, boxPrice: null, hidden: false })]);
    expect((await t.db.select().from(files))[0]).toMatchObject({ kind: 'product', mime: 'image/webp', accountId: firm.account.id });
    expect(await t.storedFiles()).toHaveLength(2);
    expect((await add({ ...box, code: '4600', description: 'Офтобпараст' })).status).toBe(201);
    expect(await rows()).toContainEqual(expect.objectContaining({ boxPrice: 10000, piecesPerBox: 6, piecePrice: null, code: '4600', description: 'Офтобпараст' }));
  });

  it('[002-AC10] without a photo or a name nothing is saved', async () => {
    await refused({}, 'P10', 'photo', {}, null);
    await refused({ name: '  ' }, 'P10', 'name');
  });

  it('[002-AC11] a wrong photo saves nothing', async () => {
    for (const bad of [pdf(), jpeg(), jpeg(MAX_FILE_BYTES + 1)]) await refused({}, 'P12', 'photo', {}, bad);
  });

  it('[002-AC12] both prices empty', async () => refused({ piecePrice: '' }, 'P32', 'boxPrice'));
  it('[002-AC13] a wrong price', async () => refused({ piecePrice: '1,234' }, 'P33', 'piecePrice'));
  it('[002-AC14] a box price without the number of pieces', async () => refused({ ...box, piecesPerBox: '' }, 'P34', 'piecesPerBox'));
  it('[002-AC16] a too long name', async () => refused({ name: 'а'.repeat(101) }, 'P38', 'name', { params: { max: '100' } }));

  it('[002-AC36] a comma and a dot give one price', async () => {
    await add({ piecePrice: '12,50' });
    await add({ piecePrice: '12.50' });
    expect((await rows()).map((p) => p.piecePrice)).toEqual([1250, 1250]);
  });

  it('[002-AC15] a code of another product of the firm, also a hidden one, is refused with its name', async () => {
    const first = (await add({ code: 'AB-1', name: 'Орд' })).body.id;
    await t.db.update(products).set({ hidden: true });
    const res = await add({ code: ' AB-1 ' });
    expect([res.status, res.body]).toEqual([409, { code: 'P29', field: 'code', params: { name: 'Орд' }, productId: first }]);
    expect(await rows()).toHaveLength(1);
    expect(await t.storedFiles()).toHaveLength(2);
    // Codes are compared exactly, and another firm may have the same one.
    expect((await add({ code: 'ab-1' })).status).toBe(201);
    const other = await t.signIn({ role: 'firm' });
    expect((await addProduct(t, other.cookie, { code: 'AB-1' })).status).toBe(201);
  });

  it('[002-AC15] two at the same moment give one product and one P29', async () => {
    const both = await Promise.all([add({ code: '4600' }), add({ code: '4600' })]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await rows()).toHaveLength(1);
    expect(await t.storedFiles()).toHaveLength(2);
  });

  it('[002-AC17] a failed save leaves no product and no file', async () => {
    t.disk.failOnPut = 2;
    const res = await add();
    expect([res.status, res.body]).toEqual([500, { code: 'P28' }]);
    await nothingSaved();
  });

  it('[002-AC37] the same form sent twice, also at the same moment, is one product', async () => {
    const key = randomUUID();
    const both = await Promise.all([add({ key, code: '1' }), add({ key, code: '1' })]);
    expect(both.map((r) => r.status)).toEqual([201, 201]);
    const again = await add({ key, code: '1', name: 'Номи нав' });
    expect(new Set([...both, again].map((r) => r.body.id)).size).toBe(1);
    expect(await rows()).toEqual([expect.objectContaining({ name: 'Номи нав' })]);
    expect(await t.db.select().from(files)).toHaveLength(1);
    expect(await t.storedFiles()).toHaveLength(2);
    expect((await add({ key: 'not-a-key' })).status).toBe(400);
  });

  it('[002-AC18] a discount is saved with its last day', async () => {
    await add({ ...box, discountPrice: '90', discountUntil: TODAY });
    expect(await rows()).toEqual([expect.objectContaining({ discountPrice: 9000, discountUntil: TODAY })]);
  });

  it('[002-AC21] a discount not lower than the box price', async () => refused({ ...box, discountPrice: '100', discountUntil: TODAY }, 'P35', 'discountPrice'));
  it('[002-AC22] a discount with a past last day', async () => refused({ ...box, discountPrice: '90', discountUntil: '2026-12-31' }, 'P36', 'discountUntil'));
  it('[002-AC23] a discount without a box price', async () => refused({ discountPrice: '10', discountUntil: TODAY }, 'P39', 'discountPrice'));
  it('[002-AC38] a last day without a discount price', async () => refused({ ...box, discountUntil: TODAY }, 'P10', 'discountPrice'));
});
