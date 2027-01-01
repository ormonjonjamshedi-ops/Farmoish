import { dushanbeDay } from '@farmoish/contracts';
import { and, asc, eq, lt, type SQL } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { orders } from '../db/schema.js';
import type { Clock } from '../ports/clock.js';
import { accepted } from './claims.js';

/**
 * Returns nobody answered in their days count as accepted from then on (005-AC25). Nothing runs at night:
 * whoever reads or moves an order settles it first (ADR-0012). Nobody is told.
 */
export async function settle(db: Db, clock: Clock, which: SQL) {
  await db.transaction(async (tx) => {
    // Locked in one order, so two readers of the same orders wait for each other; the second finds none waiting.
    const due = await tx.select().from(orders)
      .where(and(which, eq(orders.claimState, 'waiting'), lt(orders.claimAnswerBy, dushanbeDay(clock.now()))))
      .orderBy(asc(orders.id)).for('update');
    for (const order of due) {
      await tx.update(orders).set({ ...(await accepted(tx, order, 'late')), version: order.version + 1 }).where(eq(orders.id, order.id));
    }
  });
}
