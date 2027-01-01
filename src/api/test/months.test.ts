import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { orders } from '../db/schema.js';
import { givenAccount } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let admin: string;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); t.clock.set('2027-03-15T08:00:00Z'); admin = (await t.signIn({ role: 'admin' })).cookie; });

let number = 100_000;
/** An order put straight into the database: «Успешно» is set by the system only from 005 on. */
const given = (firmId: string, shopId: string, doneAt: string | null, status: 'done' | 'returned' | 'sent' = 'done') =>
  t.db.insert(orders).values({
    number: ++number, firmId, shopId, sendKey: randomUUID(), status, payment: 'cash', total: 100,
    sentAt: new Date('2027-01-01T00:00:00Z'), doneAt: doneAt ? new Date(doneAt) : null,
  });
const months = (id: string, cookie = admin) => t.request('GET', `/api/admin/accounts/${id}/months`, { cookie });

describe('the numbers of the month', () => {
  it('[004-AC58] by the month of «Успешно» in Dushanbe, with the number of different shops', async () => {
    const firm = await givenAccount(t, { role: 'firm', status: 'approved' });
    const other = await givenAccount(t, { role: 'firm', status: 'approved' });
    const [one, two] = [await givenAccount(t), await givenAccount(t)];
    await given(firm.id, one.id, '2027-01-10T08:00:00Z');
    await given(firm.id, one.id, '2027-01-11T08:00:00Z');
    await given(firm.id, two.id, '2027-01-12T08:00:00Z');
    // 31 January 19:30 UTC is already 1 February in Dushanbe.
    await given(firm.id, two.id, '2027-01-31T19:30:00Z');
    await given(firm.id, two.id, null, 'returned');
    await given(firm.id, two.id, null, 'sent');
    await given(other.id, one.id, '2027-03-01T08:00:00Z');
    expect((await months(firm.id)).body).toEqual({ items: [
      { month: '2027-03', orders: 0, shops: 0 }, { month: '2027-02', orders: 1, shops: 1 }, { month: '2027-01', orders: 3, shops: 2 },
    ] });
    expect((await months(other.id)).body).toEqual({ items: [{ month: '2027-03', orders: 1, shops: 1 }] });
  });

  it('[004-AC58] this month also with nothing, also for a blocked firm; only for a firm', async () => {
    const firm = await givenAccount(t, { role: 'firm', status: 'blocked' });
    expect((await months(firm.id)).body).toEqual({ items: [{ month: '2027-03', orders: 0, shops: 0 }] });
    for (const id of [(await givenAccount(t)).id, randomUUID(), 'x']) expect(await months(id)).toMatchObject({ status: 403, body: { code: 'P26' } });
  });

  it('[004-AC62] only the admin reads them', async () => {
    const firm = await t.signIn({ role: 'firm' });
    const shop = await t.signIn({ role: 'shop' });
    for (const cookie of [firm.cookie, shop.cookie]) expect((await months(firm.account.id, cookie)).status).toBe(403);
  });
});
