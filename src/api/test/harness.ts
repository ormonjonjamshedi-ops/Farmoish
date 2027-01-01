import { randomBytes } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication, Type } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { connect, migrateDatabase, ensureDatabase, type Db } from '../db/database.js';
import { accounts, sessions } from '../db/schema.js';
import type { Clock } from '../ports/clock.js';
import type { SmsSender } from '../ports/sms.js';
import { diskStore } from '../files/store.js';
import { hashToken } from '../access/token.js';
export { listRoutes } from './routes.js';

export class FakeClock implements Clock {
  private time = Date.parse('2027-01-01T08:00:00Z');
  now() { return new Date(this.time); }
  advance(ms: number) { this.time += ms; }
  set(time: string) { this.time = Date.parse(time); }
}

export class FakeSms implements SmsSender {
  sent: { phone: string; text: string }[] = [];
  refuse = false;
  async send(phone: string, text: string) {
    if (this.refuse) throw new Error('refused');
    this.sent.push({ phone, text });
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Reply { status: number; body: any; cookies: string[] }
export interface RequestOptions { body?: unknown; form?: FormData; cookie?: string; headers?: Record<string, string> }

let phoneCounter = 0;

export async function startApp(options: { controllers?: Type[] } = {}) {
  const publicUrl = 'http://localhost:3000';
  const url = `postgres://farmoish@127.0.0.1:54329/farmoish_test_${process.env.VITEST_POOL_ID ?? '0'}`;
  await ensureDatabase(url);
  const database = connect(url);
  await migrateDatabase(database.db);

  const clock = new FakeClock();
  const sms = new FakeSms();
  const logs: string[] = [];
  const filesDir = await mkdtemp(join(tmpdir(), 'farmoish-'));
  const store = diskStore(filesDir);
  /** Set `failOnPut` to n to make the n-th next file save fail; `keeps` names files that cannot be removed. */
  const disk = { failOnPut: 0, keeps: [] as string[] };
  const files = {
    ...store,
    async put(content: Buffer) {
      if (disk.failOnPut && --disk.failOnPut === 0) throw new Error('disk full');
      return store.put(content);
    },
    async remove(name: string) {
      if (disk.keeps.includes(name)) throw new Error('file is locked');
      return store.remove(name);
    },
  };
  const config = loadConfig({ NODE_ENV: 'test', DATABASE_URL: url, PUBLIC_URL: publicUrl });
  const app: INestApplication = await createApp({ config, database, clock, sms, files, log: (line) => logs.push(line), controllers: options.controllers });
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl();
  const db: Db = database.db;

  async function request(method: string, path: string, opts: RequestOptions = {}): Promise<Reply> {
    const headers: Record<string, string> = { ...opts.headers };
    if (opts.cookie) {
      headers.cookie = opts.cookie;
      headers.origin ??= publicUrl;
    }
    if (headers.origin === '') delete headers.origin;
    if (opts.body !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(base + path, { method, headers, body: opts.form ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)) });
    const text = await res.text();
    let body: unknown = text;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, body, cookies: res.headers.getSetCookie().map((c) => c.split(';')[0]!) };
  }

  /** Puts an approved account with an open session straight into the database. */
  async function signIn(opts: { role: 'firm' | 'shop' | 'admin'; temporaryPassword?: boolean }) {
    phoneCounter += 1;
    const [account] = await db.insert(accounts).values({
      phone: `+9929${String(phoneCounter).padStart(8, '0')}`,
      role: opts.role,
      status: 'approved',
      name: 'Test',
      passwordIsTemporary: opts.temporaryPassword ?? false,
      submittedAt: clock.now(),
    }).returning();
    const token = randomBytes(32).toString('base64url');
    await db.insert(sessions).values({
      tokenHash: hashToken(token),
      accountId: account!.id,
      createdAt: clock.now(),
      endsAt: new Date(clock.now().getTime() + 30 * 24 * 3600_000),
    });
    return { account: account!, token, cookie: `sid=${token}` };
  }

  return {
    app, db, clock, sms, logs, publicUrl, request, signIn, disk, files,
    storedFiles: () => readdir(filesDir),
    async reset() {
      await db.execute(sql`truncate accounts, files, phone_codes, login_attempts, tickets, sessions cascade`);
      sms.sent = [];
      sms.refuse = false;
      disk.failOnPut = 0;
      disk.keeps = [];
      for (const name of await readdir(filesDir)) await rm(join(filesDir, name), { force: true });
      logs.length = 0;
    },
    async close() {
      await app.close();
      await database.close();
      await rm(filesDir, { recursive: true, force: true });
    },
  };
}

export type TestApp = Awaited<ReturnType<typeof startApp>>;

/** Value of one cookie out of a reply, as `name=value` for the next request. */
export const cookieOf = (reply: Reply, name: string) => reply.cookies.find((c) => c.startsWith(`${name}=`));
