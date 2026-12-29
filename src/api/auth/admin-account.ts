import { and, eq, isNull } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { accounts, sessions } from '../db/schema.js';
import { hashPassword } from './passwords.js';

/** Creates the admin or changes its password. Only the developer's command calls this: the site cannot. */
export async function saveAdmin(db: Db, input: { phone: string; password: string; now: Date }) {
  const passwordHash = await hashPassword(input.password);
  await db.transaction(async (tx) => {
    const [found] = await tx.select().from(accounts).where(eq(accounts.phone, input.phone));
    if (found && found.role !== 'admin') throw new Error('This number already belongs to a firm or a shop.');
    if (!found) {
      await tx.insert(accounts).values({ phone: input.phone, role: 'admin', status: 'approved', name: 'Admin', passwordHash, submittedAt: input.now });
      return;
    }
    await tx.update(accounts).set({ passwordHash }).where(eq(accounts.id, found.id));
    await tx.update(sessions).set({ revokedAt: input.now }).where(and(eq(sessions.accountId, found.id), isNull(sessions.revokedAt)));
  });
}
