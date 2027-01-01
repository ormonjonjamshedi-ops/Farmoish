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
const codes = async (side: 'firm' | 'shop') => (await d.told(side)).map((n) => n.code);

describe('confirming the delivery and the receipt', () => {
  it('[005-AC1] the firm confirms, the status stays', async () => {
    const id = await d.accepted();
    expect(await d.by('firm', 'confirm', id)).toMatchObject(ok);
    expect(await d.stored(id)).toMatchObject({ status: 'accepted', firmConfirmedAt: t.clock.now(), shopConfirmedAt: null, doneAt: null, version: 3 });
    for (const side of ['firm', 'shop'] as const) expect(await d.get(side, id)).toMatchObject({ status: 'accepted', confirmed: { firm: true, shop: false } });
  });

  it('[005-AC2] the shop confirms, the status stays', async () => {
    const id = await d.accepted();
    expect(await d.by('shop', 'confirm', id)).toMatchObject(ok);
    expect(await d.stored(id)).toMatchObject({ status: 'accepted', shopConfirmedAt: t.clock.now(), firmConfirmedAt: null, version: 3 });
    for (const side of ['firm', 'shop'] as const) expect(await d.get(side, id)).toMatchObject({ confirmed: { firm: false, shop: true } });
  });

  it('[005-AC3] the second confirmation makes it done, whichever side is first', async () => {
    for (const [first, second] of [['firm', 'shop'], ['shop', 'firm']] as const) {
      const id = await d.accepted();
      await d.by(first, 'confirm', id);
      expect(await d.by(second, 'confirm', id)).toMatchObject(ok);
      expect(await d.stored(id)).toMatchObject({ status: 'done', doneAt: t.clock.now() });
      for (const side of [first, second]) {
        expect(await d.get(side, id)).toMatchObject({ status: 'done' });
        expect(await d.list(side)).toContainEqual(expect.objectContaining({ id, status: 'done' }));
      }
    }
  });

  it('[005-AC4] each side sees that the other has confirmed, and what is left to it', async () => {
    const id = await d.accepted();
    await d.by('firm', 'confirm', id);
    expect(await d.get('firm', id)).toMatchObject({ can: { confirm: false } });
    expect(await d.get('shop', id)).toMatchObject({ confirmed: { firm: true }, can: { confirm: true } });
  });

  it('[005-AC5] before the promised day, on it and after it', async () => {
    for (const day of ['2027-01-01', '2027-01-02', '2027-01-20']) {
      t.clock.set('2027-01-01T08:00:00Z');
      const id = await d.accepted();
      t.clock.set(`${day}T08:00:00Z`);
      expect(await d.by('shop', 'confirm', id), day).toMatchObject(ok);
      expect(await d.by('firm', 'confirm', id), day).toMatchObject(ok);
      expect((await d.stored(id)).status).toBe('done');
    }
  });

  it('[005-AC6] a new confirmation of the same side is refused', async () => {
    const id = await d.accepted();
    await d.by('firm', 'confirm', id);
    expect(await d.by('firm', 'confirm', id)).toMatchObject(p52);
    expect((await d.stored(id)).version).toBe(3);
  });

  it('[005-AC7] counted for the admin in the month it became done in Dushanbe', async () => {
    // Sessions end after 30 days, so the two sides sign in late in January.
    t.clock.set('2027-01-25T08:00:00Z');
    d = await dealsOf(t);
    const id = await d.accepted();
    await d.by('firm', 'confirm', id);
    // 31 January, 19:30 UTC is 1 February in Dushanbe.
    t.clock.set('2027-01-31T19:30:00Z');
    expect(await d.by('shop', 'confirm', id)).toMatchObject(ok);
    const admin = await t.signIn({ role: 'admin' });
    const res = await t.request('GET', `/api/admin/accounts/${d.firm.account.id}/months`, { cookie: admin.cookie });
    expect(res.body).toEqual({ items: [{ month: '2027-02', orders: 1, shops: 1 }] });
  });

  it("[005-AC29] the other side's confirmation since the page was opened does not get in the way", async () => {
    for (const [first, second] of [['firm', 'shop'], ['shop', 'firm']] as const) {
      const id = await d.accepted();
      const { version } = await d.stored(id);
      await d.by(first, 'confirm', id);
      expect(await d.by(second, 'confirm', id, { version })).toMatchObject(ok);
      expect((await d.stored(id)).status).toBe('done');
    }
  });

  it('[005-AC29] a version from before something else happened is still refused', async () => {
    const id = await d.sent();
    const { version } = await d.stored(id);
    await d.by('firm', 'accept', id, { day: '2027-01-02' });
    await d.by('firm', 'confirm', id);
    for (const wrong of [version, 9, undefined, '3']) expect(await d.by('shop', 'confirm', id, { version: wrong }), String(wrong)).toMatchObject(p52);
    expect((await d.stored(id)).shopConfirmedAt).toBeNull();
  });

  it('[005-AC31] the same confirmation again changes nothing and tells nobody twice', async () => {
    const id = await d.accepted();
    const { version } = await d.stored(id);
    const both = await Promise.all([d.by('firm', 'confirm', id, { version }), d.by('firm', 'confirm', id, { version })]);
    expect(both.map((r) => r.status)).toEqual([201, 201]);
    expect((await d.stored(id)).version).toBe(version + 1);
    expect(await codes('shop')).toEqual(['P80']);
    await d.by('shop', 'confirm', id);
    const before = await d.stored(id);
    expect(await d.by('firm', 'confirm', id, { version })).toMatchObject(ok);
    expect(await d.stored(id)).toEqual(before);
    expect(await codes('shop')).toEqual(['P80']);
  });

  it('[005-AC33] the other side is told of the first confirmation only', async () => {
    const one = await d.accepted();
    await d.by('firm', 'confirm', one);
    expect(await codes('shop')).toEqual(['P80']);
    await d.by('shop', 'confirm', one);
    expect(await codes('firm')).toEqual([]);
    const two = await d.accepted();
    await d.by('shop', 'confirm', two);
    await d.by('firm', 'confirm', two);
    expect(await codes('firm')).toEqual(['P81']);
    expect(await codes('shop')).toEqual(['P80']);
  });

  it('[005-AC8] no other day once either side has confirmed', async () => {
    for (const side of ['firm', 'shop'] as const) {
      const id = await d.accepted();
      await d.by(side, 'confirm', id);
      expect(await d.get('firm', id)).toMatchObject({ can: { day: false }, days: null });
      expect(await d.by('firm', 'day', id, { day: '2027-01-03' })).toMatchObject(p52);
      expect((await d.stored(id)).deliveryDay).toBe('2027-01-02');
    }
  });

  it('[005-AC9] the firm may still return the whole order after its own confirmation', async () => {
    const id = await d.accepted();
    await d.by('firm', 'confirm', id);
    expect(await d.get('firm', id)).toMatchObject({ can: { return: true } });
    expect(await d.by('firm', 'return', id)).toMatchObject(ok);
    expect((await d.stored(id)).status).toBe('returned');
  });

  it('[005-AC10] no return by the firm once the shop has confirmed', async () => {
    const id = await d.accepted();
    await d.by('shop', 'confirm', id);
    expect(await d.get('firm', id)).toMatchObject({ can: { return: false } });
    expect(await d.by('firm', 'return', id)).toMatchObject(p52);
    expect((await d.stored(id)).status).toBe('accepted');
  });

  it('[005-AC11] no cancelling after the promised day once anyone has confirmed', async () => {
    for (const side of ['firm', 'shop'] as const) {
      t.clock.set('2027-01-01T08:00:00Z');
      const id = await d.accepted();
      await d.by(side, 'confirm', id);
      t.clock.set('2027-01-05T08:00:00Z');
      expect(await d.get('shop', id)).toMatchObject({ can: { cancel: false } });
      expect(await d.by('shop', 'cancel', id)).toMatchObject(p52);
    }
  });

  it('[005-AC40] nothing to confirm on an order that is new, done, returned or cancelled, and done is final', async () => {
    const fresh = await d.sent();
    const done = await d.accepted();
    await d.by('firm', 'confirm', done);
    await d.by('shop', 'confirm', done);
    const returned = await d.accepted();
    await d.by('firm', 'return', returned);
    const cancelled = await d.sent();
    await d.by('shop', 'cancel', cancelled);
    for (const id of [fresh, done, returned, cancelled]) {
      const before = await d.stored(id);
      for (const side of ['firm', 'shop'] as const) {
        expect(await d.by(side, 'confirm', id)).toMatchObject(p52);
        expect(await d.get(side, id)).toMatchObject({ can: { confirm: false } });
      }
      expect(await d.stored(id)).toEqual(before);
    }
    t.clock.set('2027-01-09T08:00:00Z');
    for (const [side, path, body] of [['firm', 'accept', { day: '2027-01-10' }], ['firm', 'day', { day: '2027-01-10' }], ['firm', 'return', {}], ['shop', 'cancel', {}]] as const) {
      expect(await d.by(side, path, done, body), path).toMatchObject(p52);
    }
    expect(await d.get('firm', done)).toMatchObject({ status: 'done', can: { accept: false, day: false, return: false, confirm: false } });
    expect(await d.get('shop', done)).toMatchObject({ can: { change: false, cancel: false, confirm: false } });
  });
});
