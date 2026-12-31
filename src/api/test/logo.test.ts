import { MAX_FILE_BYTES } from '@farmoish/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files } from '../db/schema.js';
import { startApp, type TestApp } from './harness.js';
import { realPicture } from './product-kit.js';
import { jpeg, pdf } from './samples.js';

let t: TestApp;
let firm: Awaited<ReturnType<TestApp['signIn']>>;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); firm = await t.signIn({ role: 'firm' }); });

async function put(cookie: string, picture?: Buffer) {
  const form = new FormData();
  if (picture) form.append('logo', new Blob([new Uint8Array(picture)]), 'logo.png');
  return t.request('PUT', '/api/me/logo', { cookie, form });
}
const me = async (cookie: string) => (await t.request('GET', '/api/me', { cookie })).body;

describe('the logo of a firm', () => {
  it('[002-AC28] set, then replaced by another, the old one removed', async () => {
    expect((await me(firm.cookie)).logo).toBeNull();
    const first = await put(firm.cookie, await realPicture());
    expect(first.status).toBe(200);
    expect((await me(firm.cookie)).logo).toEqual({ id: first.body.id });
    const old = await t.storedFiles();
    const second = await put(firm.cookie, await realPicture());
    expect(second.body.id).not.toBe(first.body.id);
    expect((await me(firm.cookie)).logo).toEqual({ id: second.body.id });
    expect(await t.db.select().from(files)).toEqual([expect.objectContaining({ id: second.body.id, kind: 'logo' })]);
    expect((await t.storedFiles()).filter((name) => old.includes(name))).toEqual([]);
    expect(await t.storedFiles()).toHaveLength(2);
  });

  it('[002-AC28] a new logo stays when the earlier one cannot be removed from the disk', async () => {
    await put(firm.cookie, await realPicture());
    t.disk.keeps = await t.storedFiles();
    const { status, body } = await put(firm.cookie, await realPicture());
    expect(status).toBe(200);
    expect((await me(firm.cookie)).logo).toEqual({ id: body.id });
    expect((await t.request('GET', `/api/files/${body.id}`, { cookie: firm.cookie })).status).toBe(200);
  });

  it('[002-AC29] a wrong file or none keeps the old logo', async () => {
    const { id } = (await put(firm.cookie, await realPicture())).body;
    const stored = await t.storedFiles();
    for (const bad of [pdf(), jpeg(), jpeg(MAX_FILE_BYTES + 1)]) expect((await put(firm.cookie, bad)).body).toEqual({ code: 'P12', field: 'logo' });
    expect((await put(firm.cookie)).body).toEqual({ code: 'P10', field: 'logo' });
    expect((await me(firm.cookie)).logo).toEqual({ id });
    expect(await t.storedFiles()).toEqual(stored);
  });

  it('[002-AC30] the admin sees the logo in the details of the firm', async () => {
    const admin = await t.signIn({ role: 'admin' });
    const details = async () => (await t.request('GET', `/api/admin/accounts/${firm.account.id}`, { cookie: admin.cookie })).body;
    expect((await details()).logo).toBeNull();
    const { id } = (await put(firm.cookie, await realPicture())).body;
    expect((await details()).logo).toEqual({ id });
    expect((await t.request('GET', `/api/files/${id}`, { cookie: admin.cookie })).status).toBe(200);
  });

  it('[002-AC33] [002-AC34] no other firm or visitor sees it, and nobody else changes it', async () => {
    const { id } = (await put(firm.cookie, await realPicture())).body;
    const [shop, other, admin] = [await t.signIn({ role: 'shop' }), await t.signIn({ role: 'firm' }), await t.signIn({ role: 'admin' })];
    for (const cookie of [other.cookie]) expect(await t.request('GET', `/api/files/${id}`, { cookie })).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect((await t.request('GET', `/api/files/${id}`)).status).toBe(401);
    for (const cookie of [shop.cookie, admin.cookie]) expect(await put(cookie, await realPicture())).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect(await t.db.select().from(files)).toEqual([expect.objectContaining({ id, accountId: firm.account.id })]);
  });
});
