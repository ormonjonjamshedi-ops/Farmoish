import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { products } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { dealsOf } from './order-kit.js';

let t: TestApp;
let d: Awaited<ReturnType<typeof dealsOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); t.clock.set('2027-01-01T08:00:00Z'); d = await dealsOf(t); });

const p52 = { status: 409, body: { code: 'P52' } };
const ok = { status: 201, body: {} };
const codes = async (side: 'firm' | 'shop') => (await d.told(side)).map((n) => n.code);
const sides = ['shop', 'firm'] as const;

/** An accepted order of 5 × 10 сомонӣ and 2 × 3 сомонӣ, of which the shop returns `back`. */
async function claimed(back: { big?: number; small?: number } = { big: 2, small: 2 }, confirmed = false) {
  const id = await d.accepted([{ price: 1000, quantity: 5 }, { price: 300, quantity: 2 }]);
  const lines = (await d.get('shop', id)).lines as { id: string; price: number }[];
  const [big, small] = lines.map((l) => l.id) as [string, string];
  if (confirmed) await d.by('firm', 'confirm', id);
  const goods = [[big, back.big], [small, back.small]].flatMap(([line, quantity]) => (quantity ? [{ id: line, quantity, reason: 'broken' }] : []));
  await d.by('shop', 'claim', id, { lines: goods });
  return { id, big, small, goods };
}
const accept = (id: string, body: object = {}) => d.by('firm', 'claim/accept', id, body);
const reject = (id: string, body: object = {}) => d.by('firm', 'claim/reject', id, body);

describe('the firm answers a return', () => {
  it('[005-AC22] part accepted: the rest and its sum stay, at the order prices, and both confirm anew', async () => {
    const o = await claimed({ big: 2, small: 2 }, true);
    await t.db.update(products).set({ piecePrice: 9999 });
    expect(await d.get('firm', o.id)).toMatchObject({ can: { answer: true } });
    expect(await accept(o.id)).toMatchObject(ok);
    expect(await d.stored(o.id)).toMatchObject({ status: 'accepted', claimState: 'accepted', total: 3000, firmConfirmedAt: null, shopConfirmedAt: null });
    for (const side of sides) {
      const order = await d.get(side, o.id);
      expect(order).toMatchObject({ status: 'accepted', total: 3000, confirmed: { firm: false, shop: false }, claim: { state: 'accepted', total: 2600, rest: 3000 } });
      expect(order.lines).toMatchObject([{ id: o.big, quantity: 3, price: 1000, sum: 3000 }]);
      expect(order.lines).toHaveLength(1);
    }
  });

  it('[005-AC23] everything accepted: «Возврат», goods and sum stay', async () => {
    const o = await claimed({ big: 5, small: 2 });
    expect(await accept(o.id)).toMatchObject(ok);
    for (const side of sides) {
      const order = await d.get(side, o.id);
      expect(order).toMatchObject({ status: 'returned', total: 5600, claim: { state: 'accepted', rest: 0, total: 5600 } });
      expect(order.lines).toMatchObject([{ quantity: 5 }, { quantity: 2 }]);
    }
  });

  it('[005-AC24] rejected, with or without a reason: goods and sum stay and both confirm anew', async () => {
    for (const reason of ['Мол дуруст аст', undefined]) {
      const o = await claimed({ big: 2 }, true);
      expect(await reject(o.id, { reason })).toMatchObject(ok);
      expect(await d.stored(o.id)).toMatchObject({ status: 'accepted', claimState: 'rejected', total: 5600, firmConfirmedAt: null, shopConfirmedAt: null });
      for (const side of sides) {
        const order = await d.get(side, o.id);
        expect(order).toMatchObject({ claim: { state: 'rejected', answerReason: reason ?? null } });
        expect(order.lines).toMatchObject([{ quantity: 5 }, { quantity: 2 }]);
      }
    }
  });

  it('[005-AC18] a reason of 501 signs is refused', async () => {
    const o = await claimed();
    expect(await reject(o.id, { reason: 'а'.repeat(501) })).toMatchObject({ status: 400, body: { code: 'P38', params: { max: '500' } } });
    expect((await d.stored(o.id)).status).toBe('claimed');
    expect(await reject(o.id, { reason: '🙂'.repeat(500) })).toMatchObject(ok);
  });

  it('[005-AC26] after an answer both confirm anew and the order becomes done', async () => {
    for (const answer of [accept, reject]) {
      const o = await claimed({ big: 2 }, true);
      await answer(o.id);
      for (const side of sides) expect(await d.get(side, o.id)).toMatchObject({ can: { confirm: true } });
      expect(await d.get('shop', o.id)).toMatchObject({ can: { claim: false } });
      expect(await d.by('firm', 'confirm', o.id)).toMatchObject(ok);
      expect((await d.stored(o.id)).status).toBe('accepted');
      expect(await d.by('shop', 'confirm', o.id)).toMatchObject(ok);
      expect((await d.stored(o.id)).status).toBe('done');
    }
  });

  it('[005-AC10] [005-AC11] [005-AC8] [005-AC21] an answered return leaves no return by the firm, no cancelling, no other day, no second return', async () => {
    for (const answer of [accept, reject]) {
      t.clock.set('2027-01-01T08:00:00Z');
      const o = await claimed({ big: 2 });
      await answer(o.id);
      expect(await d.get('firm', o.id)).toMatchObject({ can: { return: false, day: false, answer: false } });
      expect(await d.get('shop', o.id)).toMatchObject({ can: { claim: false } });
      for (const [side, path, body] of [['firm', 'return', {}], ['firm', 'day', { day: '2027-01-03' }], ['shop', 'claim', { lines: o.goods }]] as const) {
        expect(await d.by(side, path, o.id, body), path).toMatchObject(p52);
      }
      t.clock.set('2027-01-05T08:00:00Z');
      expect(await d.by('shop', 'cancel', o.id)).toMatchObject(p52);
    }
  });

  it('[005-AC27] after part of it, the накладной has the rest and the returned goods', async () => {
    const o = await claimed({ big: 2, small: 2 });
    await accept(o.id);
    const order = await d.get('shop', o.id);
    expect(order.lines.map((l: { quantity: number }) => l.quantity)).toEqual([3]);
    expect(order.claim.lines.map((l: { quantity: number; reason: string }) => [l.quantity, l.reason])).toEqual([[2, 'broken'], [2, 'broken']]);
  });

  it('[005-AC28] both lists show the status and the sum of the накладной', async () => {
    const o = await claimed({ big: 2 });
    for (const side of sides) expect(await d.list(side)).toContainEqual(expect.objectContaining({ id: o.id, status: 'claimed', total: 5600 }));
    await accept(o.id);
    for (const side of sides) expect(await d.list(side)).toContainEqual(expect.objectContaining({ id: o.id, status: 'accepted', total: 3600 }));
  });

  it('[005-AC31] the same answer again counts once; the other answer is refused', async () => {
    const o = await claimed();
    const { version } = await d.stored(o.id);
    const both = await Promise.all([reject(o.id, { version, reason: 'x' }), reject(o.id, { version, reason: ' x ' })]);
    expect(both.map((r) => r.status)).toEqual([201, 201]);
    expect(await codes('shop')).toEqual(['P84']);
    expect(await accept(o.id, { version })).toMatchObject(p52);
    expect(await reject(o.id, { version, reason: 'y' })).toMatchObject(p52);
    await d.by('shop', 'confirm', o.id);
    expect(await reject(o.id, { version, reason: 'x' })).toMatchObject(ok);
    expect(await codes('shop')).toEqual(['P84']);
  });

  it('[005-AC33] after an answer the first confirmation is told again', async () => {
    for (const [answer, told] of [[accept, 'P83'], [reject, 'P84']] as const) {
      const o = await claimed();
      const of = async (side: 'firm' | 'shop') => (await d.told(side)).filter((n) => n.orderId === o.id).map((n) => n.code).sort();
      await answer(o.id);
      await d.by('shop', 'confirm', o.id);
      expect(await of('firm')).toEqual(['P81', 'P82']);
      await d.by('firm', 'confirm', o.id);
      expect(await of('firm')).toEqual(['P81', 'P82']);
      expect(await of('shop')).toEqual([told]);
    }
  });

  it('[005-AC35] the shop is told the answer, with the reason of a rejection', async () => {
    const taken = await claimed();
    await accept(taken.id);
    const no = await claimed();
    await reject(no.id, { reason: 'Мол дуруст аст' });
    const bare = await claimed();
    await reject(bare.id);
    const told = (await d.told('shop')).map((n) => [n.code, n.reason]);
    expect(told).toHaveLength(3);
    expect(told).toEqual(expect.arrayContaining([['P83', null], ['P84', 'Мол дуруст аст'], ['P84', null]]));
  });

  it('[005-AC40] no answer to an order without a waiting return', async () => {
    const whole = await claimed({ big: 5, small: 2 });
    await accept(whole.id);
    for (const [status, id] of Object.entries({ ...(await d.idle()), taken: await d.accepted(), whole: whole.id })) {
      expect((await d.get('firm', id)).can.answer, status).toBe(false);
      const before = await d.stored(id);
      for (const answer of [accept, reject]) expect(await answer(id), status).toMatchObject(p52);
      expect(await d.stored(id)).toEqual(before);
    }
  });
});
