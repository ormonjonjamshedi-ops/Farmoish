import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './harness.js';
import { dealsOf } from './order-kit.js';

let t: TestApp;
let d: Awaited<ReturnType<typeof dealsOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); t.clock.set('2027-01-01T08:00:00Z'); d = await dealsOf(t); });

const p52 = { status: 409, body: { code: 'P52' } };
const ok = { status: 201, body: {} };
const sides = ['shop', 'firm'] as const;
// The return is sent on 1 January, so the firm answers until 4 January ends in Dushanbe (19:00 UTC).
const LAST = '2027-01-04T18:59:59Z';
const AFTER = '2027-01-04T19:00:00Z';

/** An accepted order of 5 × 10 сомонӣ, of which the shop returns `back`, perhaps after «Расондам» of the firm. */
async function claimed(back = 2, confirmed = false) {
  const id = await d.accepted([{ price: 1000, quantity: 5 }]);
  if (confirmed) await d.by('firm', 'confirm', id);
  const [line] = (await d.get('shop', id)).lines as { id: string }[];
  await d.by('shop', 'claim', id, { lines: [{ id: line!.id, quantity: back, reason: 'broken' }] });
  return { id, line: line!.id, version: (await d.stored(id)).version };
}

describe('a return nobody answered', () => {
  it('[005-AC25] until the end of the third day the firm still answers', async () => {
    const o = await claimed();
    t.clock.set(LAST);
    expect(await d.get('firm', o.id)).toMatchObject({ status: 'claimed', can: { answer: true } });
    expect(await d.by('firm', 'claim/reject', o.id)).toMatchObject(ok);
    expect((await d.stored(o.id)).claimState).toBe('rejected');
  });

  it('[005-AC25] from the fourth day it counts as accepted, a part or everything, and a late answer is refused', async () => {
    const part = await claimed(2, true);
    const all = await claimed(5);
    t.clock.set(AFTER);
    for (const path of ['claim/reject', 'claim/accept']) expect(await d.by('firm', path, part.id, { version: part.version })).toMatchObject(p52);
    expect(await d.stored(part.id)).toMatchObject({ status: 'accepted', claimState: 'late', total: 3000, firmConfirmedAt: null, shopConfirmedAt: null, version: part.version + 1 });
    for (const side of sides) {
      expect(await d.get(side, part.id)).toMatchObject({ status: 'accepted', total: 3000, lines: [{ quantity: 3 }], claim: { state: 'late' } });
      expect(await d.get(side, all.id)).toMatchObject({ status: 'returned', total: 5000, lines: [{ quantity: 5 }], claim: { state: 'late', rest: 0 } });
    }
  });

  it('[005-AC26] after a late acceptance both confirm anew', async () => {
    const o = await claimed(2, true);
    t.clock.set(AFTER);
    // A page opened now shows the order as settled; an older one gets П-52 like after any change.
    await d.get('shop', o.id);
    expect(await d.by('shop', 'confirm', o.id)).toMatchObject(ok);
    // «Расондам» from before the return was for other goods.
    expect((await d.stored(o.id)).status).toBe('accepted');
    expect(await d.by('firm', 'confirm', o.id)).toMatchObject(ok);
    expect(await d.stored(o.id)).toMatchObject({ status: 'done', claimState: 'late', total: 3000 });
  });

  it('[005-AC27] [005-AC28] a list alone settles it, once, also when two are read at the same moment', async () => {
    const o = await claimed();
    t.clock.set(AFTER);
    const [shop, firm] = await Promise.all([d.list('shop'), d.list('firm')]);
    for (const items of [shop, firm]) expect(items).toContainEqual(expect.objectContaining({ id: o.id, status: 'accepted', total: 3000 }));
    expect((await d.stored(o.id)).version).toBe(o.version + 1);
  });

  it('[005-AC33] nobody is told of it, but of the first confirmation afterwards', async () => {
    const o = await claimed();
    t.clock.set(AFTER);
    await d.get('shop', o.id);
    const codes = async (side: 'shop' | 'firm') => (await d.told(side)).map((n) => n.code);
    expect(await codes('shop')).toEqual([]);
    expect(await codes('firm')).toEqual(['P82']);
    await d.by('firm', 'confirm', o.id);
    expect(await codes('shop')).toEqual(['P80']);
    await d.by('shop', 'confirm', o.id);
    expect(await codes('firm')).toEqual(['P82']);
  });

  it("[005-AC25] another's order is not settled by asking for it", async () => {
    const o = await claimed();
    t.clock.set(AFTER);
    const other = await t.signIn({ role: 'firm' });
    expect(await t.request('GET', `/api/firm/orders/${o.id}`, { cookie: other.cookie })).toMatchObject({ status: 403 });
    expect((await d.stored(o.id)).status).toBe('claimed');
  });
});
