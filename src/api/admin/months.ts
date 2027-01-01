import { dushanbeDay } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, countDistinct, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { accounts, orders } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { UUID } from './queries.js';

/** How many orders of a firm became «Успешно» in each month, and from how many shops (R-065). */
@Injectable()
export class Months {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  async of(firmId: string) {
    const [firm] = UUID.test(firmId)
      ? await this.db.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.id, firmId), eq(accounts.role, 'firm')))
      : [];
    if (!firm) throw new ApiError(403, 'P26');
    // Tajikistan has one time zone and no summer time.
    const month = sql<string>`to_char(${orders.doneAt} at time zone 'Asia/Dushanbe', 'YYYY-MM')`;
    const items = await this.db.select({ month, orders: count(), shops: countDistinct(orders.shopId) }).from(orders)
      .where(and(eq(orders.firmId, firm.id), eq(orders.status, 'done')))
      .groupBy(month)
      .orderBy(desc(month));
    const current = dushanbeDay(this.clock.now()).slice(0, 7);
    if (items[0]?.month !== current) items.unshift({ month: current, orders: 0, shops: 0 });
    return { items };
  }
}
