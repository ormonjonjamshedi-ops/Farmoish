import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { givenAccount, givenFile } from './fixtures.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
let cookie: string;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => {
  await t.reset();
  cookie = (await t.signIn({ role: 'admin' })).cookie;
});

const get = (path: string) => t.request('GET', `/api/admin/accounts${path}`, { cookie });
const names = (body: { items: { name: string }[] }) => body.items.map((item) => item.name);
const at = (day: number) => new Date(Date.UTC(2027, 0, day));

describe('admin list', () => {
  it('[001-AC26] pending list, oldest first', async () => {
    await givenAccount(t, { name: 'Нав', submittedAt: at(2) });
    await givenAccount(t, { name: 'Кӯҳна', role: 'firm', submittedAt: at(1) });
    const res = await get('?status=pending');
    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(['Кӯҳна', 'Нав']);
    expect(res.body.items[0]).toMatchObject({ role: 'firm', phone: expect.stringMatching(/^\+992\d{9}$/), submittedAt: at(1).toISOString() });
  });

  it('[001-AC27] approved and rejected lists, without the admin', async () => {
    await givenAccount(t, { name: 'А', status: 'approved', decidedAt: at(1) });
    await givenAccount(t, { name: 'Б', status: 'approved', decidedAt: at(2) });
    await givenAccount(t, { name: 'В', status: 'rejected', rejectReason: 'Ҳуҷҷат норавшан', decidedAt: at(1) });
    expect(names((await get('?status=approved')).body)).toEqual(['Б', 'А']);
    expect((await get('?status=rejected')).body.items).toEqual([expect.objectContaining({ name: 'В', rejectReason: 'Ҳуҷҷат норавшан' })]);
  });

  it('[001-AC27] the approved list tells the size, [001-AC63] and who can get the message again', async () => {
    await givenAccount(t, { name: 'Нав', role: 'firm', size: 'large', status: 'approved', passwordIsTemporary: true, decidedAt: at(2) });
    await givenAccount(t, { name: 'Кӯҳна', status: 'approved', decidedAt: at(1) });
    expect((await get('?status=approved')).body.items).toEqual([
      expect.objectContaining({ name: 'Нав', size: 'large', canResend: true, decidedAt: at(2).toISOString() }),
      expect.objectContaining({ name: 'Кӯҳна', size: null, canResend: false, decidedAt: at(1).toISOString() }),
    ]);
  });

  it('[001-AC28] an empty list is not an error', async () => {
    for (const status of ['pending', 'approved', 'rejected']) {
      const res = await get(`?status=${status}`);
      expect([res.status, res.body]).toEqual([200, { items: [] }]);
    }
    expect((await get('?status=nonsense')).status).toBe(400);
  });

  it('[001-AC29] shop details', async () => {
    const shop = await givenAccount(t, { address: 'Кӯчаи 1', lat: 38.5, lng: 68.7 });
    const doc = await givenFile(t, shop.id, 'document');
    const photo = await givenFile(t, shop.id, 'photo');
    const res = await get(`/${shop.id}`);
    expect(res.body).toMatchObject({
      name: shop.name, phone: shop.phone, role: 'shop', status: 'pending', address: 'Кӯчаи 1', lat: 38.5, lng: 68.7,
      documents: [{ id: doc.id, mime: 'application/pdf', name: 'document.bin' }], photo: { id: photo.id },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|storedName/);
  });

  it('[001-AC30] firm details', async () => {
    const firm = await givenAccount(t, { role: 'firm', status: 'approved', size: 'large' });
    expect((await get(`/${firm.id}`)).body).toMatchObject({ name: firm.name, phone: firm.phone, role: 'firm', size: 'large' });
  });

  it('[001-AC30] an unknown id and the admin itself give the same refusal', async () => {
    for (const id of ['00000000-0000-0000-0000-000000000000', 'abc', (await t.db.query.accounts.findFirst())!.id]) {
      const res = await get(`/${id}`);
      expect([res.status, res.body], id).toEqual([403, { code: 'P26' }]);
    }
  });
});
