import { connect } from 'node:net';
import { hash } from '@node-rs/argon2';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { accounts } from '../db/schema.js';
import { cookieOf, startApp, type TestApp } from './harness.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const PHONE = '900112233';
const HOUR = 3600_000;

async function account(change: Partial<typeof accounts.$inferInsert> = {}, password = 'own-password') {
  await t.db.insert(accounts).values({
    phone: `+992${PHONE}`, role: 'shop', status: 'approved', name: 'Мағоза',
    passwordHash: await hash(password), submittedAt: t.clock.now(), ...change,
  });
}
const login = (password = 'own-password', phone = PHONE) => t.request('POST', '/api/auth/login', { body: { phone, password } });
const me = (cookie: string) => t.request('GET', '/api/me', { cookie });
const setPassword = (cookie: string, password: string, repeat = password) =>
  t.request('POST', '/api/auth/password', { cookie, body: { password, repeat } });

describe('firm and shop login', () => {
  it('[001-AC45] login with the own password', async () => {
    await account();
    const res = await login();
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ step: 'done' });
    expect((await me(cookieOf(res, 'sid')!)).body).toMatchObject({ role: 'shop', mustSetPassword: false });
  });

  it('[001-AC42] the SMS password leads to setting an own one first', async () => {
    await account({ passwordIsTemporary: true });
    const res = await login();
    expect(res.body).toEqual({ step: 'set-password' });
    expect((await me(cookieOf(res, 'sid')!)).body).toMatchObject({ mustSetPassword: true });
  });

  it('[001-AC43] own password saved, SMS password dead', async () => {
    await account({ passwordIsTemporary: true }, 'from-the-sms');
    const cookie = cookieOf(await login('from-the-sms'), 'sid')!;
    expect((await setPassword(cookie, 'my-own-password')).status).toBe(201);
    expect((await me(cookie)).body).toMatchObject({ mustSetPassword: false });
    expect((await login('from-the-sms')).body).toEqual({ code: 'P23' });
    expect((await login('my-own-password')).body).toEqual({ step: 'done' });
    expect((await setPassword(cookie, 'another-password')).status).toBe(403);
  });

  it('[001-AC44] short or different passwords', async () => {
    await account({ passwordIsTemporary: true }, 'from-the-sms');
    const cookie = cookieOf(await login('from-the-sms'), 'sid')!;
    for (const [password, repeat] of [['1234567', '1234567'], ['12345678', '12345679'], ['', '']]) {
      const res = await setPassword(cookie, password!, repeat);
      expect(res.body, password).toEqual({ code: 'P22', field: 'password' });
    }
    expect((await login('from-the-sms')).body).toEqual({ step: 'set-password' });
  });

  it('[001-AC46] the same answer for wrong, unknown, pending and rejected', async () => {
    const answers = [];
    await account();
    answers.push(await login('wrong-password'));
    answers.push(await login('own-password', '911111111'));
    await t.db.update(accounts).set({ status: 'pending' });
    answers.push(await login());
    await t.db.update(accounts).set({ status: 'rejected' });
    answers.push(await login());
    for (const res of answers) {
      expect([res.status, res.body, res.cookies]).toEqual([400, { code: 'P23' }, []]);
    }
  });

  it('[001-AC47] fifth wrong password locks for 15 minutes, unknown numbers too', async () => {
    await account();
    for (const phone of [PHONE, '911111111']) {
      for (let i = 0; i < 4; i++) expect((await login('wrong-password', phone)).body).toEqual({ code: 'P23' });
      const fifth = await login('wrong-password', phone);
      expect([fifth.status, fifth.body]).toEqual([429, { code: 'P24' }]);
      expect((await login('own-password', phone)).body).toEqual({ code: 'P24' });
    }
    t.clock.advance(15 * 60_000 + 1000);
    expect((await login()).body).toEqual({ step: 'done' });
  });

  it('[001-AC47] a right password starts the count again, parallel guesses are all counted', async () => {
    await account();
    for (let i = 0; i < 4; i++) await login('wrong-password');
    await login();
    for (let i = 0; i < 4; i++) expect((await login('wrong-password')).body).toEqual({ code: 'P23' });
    await login();
    await Promise.all(Array.from({ length: 5 }, () => login('wrong-password')));
    expect((await login()).body).toEqual({ code: 'P24' });
  });

  it('[001-AC45] many people logging in at the same moment all get in', async () => {
    await account();
    const strangers = Array.from({ length: 30 }, (_, i) => login('wrong-password', `9111111${10 + i}`));
    const [own, ...others] = await Promise.all([login(), ...strangers]);
    expect(own!.body).toEqual({ step: 'done' });
    expect(others.map((res) => res.body)).toEqual(others.map(() => ({ code: 'P23' })));
  });

  it('[001-AC4] the language of the login page is the one the next SMS uses', async () => {
    await account({ lang: 'tg' });
    const langNow = async () => (await t.db.select().from(accounts))[0]!.lang;
    const enter = (lang?: string, password = 'own-password') => t.request('POST', '/api/auth/login', { body: { phone: PHONE, password, lang } });
    await enter('ru', 'wrong-password');
    expect(await langNow()).toBe('tg');
    await enter('ru');
    expect(await langNow()).toBe('ru');
    await enter();
    expect(await langNow()).toBe('ru');
  });

  it('[001-AC52] session ends 30 days after login', async () => {
    await account();
    const cookie = cookieOf(await login(), 'sid')!;
    t.clock.advance(30 * 24 * HOUR - 1000);
    expect((await me(cookie)).status).toBe(200);
    t.clock.advance(2000);
    expect((await me(cookie)).body).toEqual({ code: 'P26', reason: 'ended' });
  });

  it('[001-AC54] logout ends only this session', async () => {
    await account();
    const first = cookieOf(await login(), 'sid')!;
    const second = cookieOf(await login(), 'sid')!;
    expect((await t.request('POST', '/api/auth/logout', { cookie: first })).status).toBe(201);
    expect((await me(first)).status).toBe(401);
    expect((await me(second)).status).toBe(200);
  });

  it('[001-AC45] the password is neither stored as text nor logged', async () => {
    await account({ passwordIsTemporary: true }, 'from-the-sms');
    const cookie = cookieOf(await login('from-the-sms'), 'sid')!;
    await setPassword(cookie, 'my-own-password');
    const [row] = await t.db.select().from(accounts).where(eq(accounts.phone, `+992${PHONE}`));
    expect(row!.passwordHash).toMatch(/^\$argon2id\$/);
    expect(t.logs.join('\n')).not.toMatch(/my-own-password|from-the-sms/);
  });
});

it('[001-AC40] [001-AC45] a login on a connection unused for some seconds is answered', async () => {
  await account();
  const { hostname, port } = new URL(await t.app.getUrl());
  // The site keeps its connections to the API. One closed here at the wrong moment turns a right password into «Хато шуд».
  const socket = connect(Number(port), hostname);
  const body = JSON.stringify({ phone: PHONE, password: 'own-password' });
  const ask = () => new Promise<string>((resolve, reject) => {
    socket.once('data', (data) => resolve(String(data).split('\r\n')[0]!)).once('close', () => reject(new Error('the API closed the connection')));
    socket.write(`POST /api/auth/login HTTP/1.1\r\nHost: ${hostname}\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\n\r\n${body}`);
  });
  expect(await ask()).toBe('HTTP/1.1 201 Created');
  await new Promise((resolve) => setTimeout(resolve, 7_000));
  expect(socket.closed).toBe(false);
  expect(await ask()).toBe('HTTP/1.1 201 Created');
  socket.removeAllListeners('close').destroy();
}, 20_000);
