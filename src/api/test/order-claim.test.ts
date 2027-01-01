import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { orderClaimLines } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { dealsOf } from './order-kit.js';

let t: TestApp;
let d: Awaited<ReturnType<typeof dealsOf>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); t.clock.set('2027-01-01T08:00:00Z'); d = await dealsOf(t); });

const p52 = { status: 409, body: { code: 'P52' } };
const ok = { status: 201, body: {} };
const refused = (code: string) => ({ status: 400, body: { code } });
const codes = async (side: 'firm' | 'shop') => (await d.told(side)).map((n) => n.code);
const two = [{ price: 1000, quantity: 5 }, { price: 300, quantity: 2 }];

/** An accepted order of 5 × 10 сомонӣ and 2 × 3 сомонӣ, with the ids of its lines. */
async function accepted() {
  const id = await d.accepted(two);
  const lines = (await d.get('shop', id)).lines as { id: string; price: number }[];
  const [big, small] = [...lines].sort((a, b) => b.price - a.price).map((l) => l.id);
  return { id, big: big!, small: small! };
}
const line = (id: string, quantity: unknown = 2, reason: unknown = 'broken') => ({ id, quantity, reason });

describe('the shop returns goods', () => {
  it('[005-AC12] before and after its own confirmation, once', async () => {
    const o = await accepted();
    expect(await d.get('shop', o.id)).toMatchObject({ can: { claim: true, confirm: true }, claim: null });
    await d.by('shop', 'confirm', o.id);
    expect(await d.get('shop', o.id)).toMatchObject({ can: { claim: true, confirm: false } });
    expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big)] })).toMatchObject(ok);
  });

  it('[005-AC14] claimed and the shop confirmed, never done, also after the firm confirmed', async () => {
    const o = await accepted();
    await d.by('firm', 'confirm', o.id);
    expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big)] })).toMatchObject(ok);
    expect(await d.stored(o.id)).toMatchObject({ status: 'claimed', claimState: 'waiting', shopConfirmedAt: t.clock.now(), doneAt: null, claimAnswerBy: '2027-01-04' });
  });

  it('[005-AC15] no goods chosen', async () => {
    const o = await accepted();
    for (const lines of [[], undefined, 'x']) expect(await d.by('shop', 'claim', o.id, { lines })).toMatchObject(refused('P75'));
    expect((await d.stored(o.id)).status).toBe('accepted');
  });

  it('[005-AC16] a quantity that is not a whole number from 1 to the ordered one', async () => {
    const o = await accepted();
    for (const quantity of ['', '0', '1.5', 'x', -1, 6, null, [2], { toString: null }]) {
      expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big, quantity)] }), JSON.stringify(quantity)).toMatchObject({ status: 400, body: { code: 'P76', params: { count: '5' } } });
    }
    expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big, '5'), line(o.small, 3)] })).toMatchObject({ body: { code: 'P76', params: { count: '2' } } });
    expect(await t.db.select().from(orderClaimLines)).toEqual([]);
  });

  it('[005-AC17] no reason, or one that is not there', async () => {
    const o = await accepted();
    for (const reason of [null, '', 'x', { toString: null }]) expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big, 1, reason)] })).toMatchObject(refused('P77'));
  });

  it('[005-AC18] a comment of 500 signs passes, 501 do not', async () => {
    const o = await accepted();
    expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big)], comment: 'а'.repeat(501) })).toMatchObject(refused('P38'));
    expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big)], comment: ' '.repeat(3) + '🙂'.repeat(500) })).toMatchObject(ok);
  });

  it('[005-AC19] both sides see the goods, the comment, both sums at the order prices and the last day', async () => {
    const o = await accepted();
    await d.by('shop', 'claim', o.id, { lines: [line(o.big, 2, 'short'), { ...line(o.small, '1', 'wrong'), price: 1 }], comment: ' Ду коробка ', total: 1 });
    for (const side of ['shop', 'firm'] as const) {
      expect(await d.get(side, o.id)).toMatchObject({
        status: 'claimed', total: 5600,
        claim: {
          state: 'waiting', answerBy: '2027-01-04', comment: 'Ду коробка', answerReason: null, total: 2300, rest: 3300,
          lines: [{ id: o.big, quantity: 2, reason: 'short', sum: 2000 }, { id: o.small, quantity: 1, reason: 'wrong', sum: 300 }],
        },
      });
    }
  });

  it('[005-AC20] [005-AC8] [005-AC11] only the answer is left to a claimed order', async () => {
    const o = await accepted();
    await d.by('shop', 'claim', o.id, { lines: [line(o.big)] });
    t.clock.set('2027-01-03T08:00:00Z');
    const before = await d.stored(o.id);
    for (const [side, path, body] of [['firm', 'confirm', {}], ['shop', 'confirm', {}], ['shop', 'cancel', {}], ['firm', 'day', { day: '2027-01-04' }], ['firm', 'return', {}], ['shop', 'claim', { lines: [line(o.small, 1)] }]] as const) {
      expect(await d.by(side, path, o.id, body), `${side} ${path}`).toMatchObject(p52);
    }
    expect(await d.stored(o.id)).toEqual(before);
    expect(await d.get('firm', o.id)).toMatchObject({ can: { accept: false, day: false, return: false, confirm: false } });
    expect(await d.get('shop', o.id)).toMatchObject({ can: { change: false, cancel: false, confirm: false, claim: false } });
  });

  it('[005-AC10] [005-AC21] no second return and no return by the firm', async () => {
    const o = await accepted();
    await d.by('shop', 'claim', o.id, { lines: [line(o.big)] });
    expect(await d.by('shop', 'claim', o.id, { lines: [line(o.big)] })).toMatchObject(p52);
    expect(await d.by('firm', 'return', o.id)).toMatchObject(p52);
  });

  it('[005-AC29] the firm confirmed since the page was opened', async () => {
    const o = await accepted();
    const { version } = await d.stored(o.id);
    await d.by('firm', 'confirm', o.id);
    expect(await d.by('shop', 'claim', o.id, { version, lines: [line(o.big)] })).toMatchObject(ok);
    expect((await d.stored(o.id)).status).toBe('claimed');
  });

  it('[005-AC30] another change meanwhile, and two different moves at the same moment', async () => {
    const o = await accepted();
    const { version } = await d.stored(o.id);
    await d.by('firm', 'day', o.id, { day: '2027-01-03' });
    expect(await d.by('shop', 'claim', o.id, { version, lines: [line(o.big)] })).toMatchObject(p52);
    const both = await Promise.all([d.by('shop', 'claim', o.id, { version: version + 1, lines: [line(o.big)] }), d.by('shop', 'confirm', o.id, { version: version + 1 })]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('[005-AC30] the order became done while the shop filled the form', async () => {
    const o = await accepted();
    await d.by('shop', 'confirm', o.id);
    const { version } = await d.stored(o.id);
    await d.by('firm', 'confirm', o.id);
    expect(await d.by('shop', 'claim', o.id, { version, lines: [line(o.big)] })).toMatchObject(p52);
    expect(await d.stored(o.id)).toMatchObject({ status: 'done', claimState: null });
  });

  it('[005-AC31] the same return again counts once; other goods are no repeat', async () => {
    const o = await accepted();
    const { version } = await d.stored(o.id);
    const body = { version, lines: [line(o.big), line(o.small, 1)], comment: 'x' };
    const both = await Promise.all([d.by('shop', 'claim', o.id, body), d.by('shop', 'claim', o.id, { ...body, lines: [line(o.small, '1'), line(o.big, '2')] })]);
    expect(both.map((r) => r.status)).toEqual([201, 201]);
    expect(await codes('firm')).toEqual(['P82']);
    expect(await d.by('shop', 'claim', o.id, { ...body, lines: [line(o.big)] })).toMatchObject(p52);
    expect((await d.stored(o.id)).version).toBe(version + 1);
  });

  it('[005-AC34] the firm is told the last day, once, and nothing of a confirmation', async () => {
    const o = await accepted();
    await d.by('shop', 'claim', o.id, { lines: [line(o.big)] });
    expect((await d.told('firm')).map((n) => [n.code, n.day])).toEqual([['P82', '2027-01-04']]);
  });

  it('[005-AC40] no return of an order that is new, done, returned or cancelled', async () => {
    for (const [status, id] of Object.entries(await d.idle())) {
      const { lines, can } = await d.get('shop', id);
      expect(can.claim, status).toBe(false);
      const before = await d.stored(id);
      expect(await d.by('shop', 'claim', id, { lines: [line(lines[0].id, 1)] }), status).toMatchObject(p52);
      expect(await d.stored(id)).toEqual(before);
    }
  });

  it('[005-AC30] a line of another order, or one named twice, is a change meanwhile', async () => {
    const o = await accepted();
    const other = await accepted();
    for (const lines of [[line(other.big)], [line(o.big), line(o.big)], [{ quantity: 1, reason: 'short' }], [{ ...line(o.big), id: { toString: null } }]]) {
      expect(await d.by('shop', 'claim', o.id, { lines })).toMatchObject(p52);
    }
  });
});
