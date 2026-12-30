import { accounts, files } from '../db/schema.js';
import type { TestApp } from './harness.js';

let counter = 0;

/** A request or account put straight into the database. */
export async function givenAccount(t: TestApp, change: Partial<typeof accounts.$inferInsert> = {}) {
  counter += 1;
  const [account] = await t.db.insert(accounts).values({
    phone: `+9927${String(counter).padStart(8, '0')}`, role: 'shop', status: 'pending', name: `Мағоза ${counter}`,
    submittedAt: t.clock.now(), ...change,
  }).returning();
  return account!;
}

export async function givenFile(t: TestApp, accountId: string, kind: 'document' | 'photo', storedName = '00000000-0000-0000-0000-000000000000') {
  const [file] = await t.db.insert(files)
    .values({ accountId, kind, mime: kind === 'photo' ? 'image/png' : 'application/pdf', bytes: 10, storedName, originalName: `${kind}.bin` })
    .returning();
  return file!;
}
