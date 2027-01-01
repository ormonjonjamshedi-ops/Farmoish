import { isDay, REASON_MAX } from '@farmoish/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type { Db } from '../db/database.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';
import { CLOCK, type Clock } from '../ports/clock.js';
import { DB } from '../tokens.js';
import { act, type Action, type Order } from './act.js';
import { reasonFrom } from './reason.js';
import type { Side } from './read.js';
import { daysFor, firmMay, shopMay } from './rules.js';

/** Every move of an order's status that one side makes. */
@Injectable()
export class Answers {
  constructor(@Inject(DB) private readonly db: Db, @Inject(CLOCK) private readonly clock: Clock) {}

  private act(
    side: Side, accountId: string, id: string, body: unknown,
    allowed: Action['allowed'], next: Action['next'], record?: Action['record'],
  ) {
    return act(this.db, this.clock, { side, accountId, id, body, allowed, next, record });
  }

  /** The day the firm named, if it is one of those it may name now (P56). */
  private dayFrom(body: unknown, order: Order, today: string) {
    const day = field(body, 'day');
    const days = daysFor(order, today)!;
    if (typeof day !== 'string' || !isDay(day) || day < days.first || day > days.last) throw new ApiError(400, 'P56', { field: 'day' });
    return day;
  }

  accept(firmId: string, id: string, body: unknown) {
    return this.act('firm', firmId, id, body, (order, today) => firmMay(order, today).accept,
      (order, today) => {
        const day = this.dayFrom(body, order, today);
        return { change: { status: 'accepted', acceptedOn: today, deliveryDay: day }, told: { code: 'P64', day } };
      });
  }

  day(firmId: string, id: string, body: unknown) {
    return this.act('firm', firmId, id, body, (order, today) => firmMay(order, today).day, (order, today) => {
      const day = this.dayFrom(body, order, today);
      return day === order.deliveryDay ? null : { change: { deliveryDay: day }, told: { code: 'P65', day } };
    });
  }

  giveBack(firmId: string, id: string, body: unknown) {
    // The reason is read once the order is known to be the firm's own: another's is P26 whatever was sent (004-AC59).
    return this.act('firm', firmId, id, body, (order, today) => firmMay(order, today).return, () => {
      const reason = reasonFrom(body, REASON_MAX);
      return { change: { status: 'returned', returnReason: reason }, told: { code: 'P66', reason } };
    });
  }

  cancel(shopId: string, id: string, body: unknown) {
    return this.act('shop', shopId, id, body, (order, today) => shopMay(order, today).cancel,
      () => ({ change: { status: 'cancelled' }, told: { code: 'P63' } }));
  }

  /** «Расондам» of the firm, «Гирифтам, ҳамааш дуруст» of the shop. The second one makes the order «Успешно» (R-025). */
  confirm(side: Side, accountId: string, id: string, body: unknown) {
    const may = (order: Order, today: string) => (side === 'shop' ? shopMay(order, today).confirm : firmMay(order, today).confirm);
    return this.act(side, accountId, id, body, may, (order) => {
      const now = this.clock.now();
      const mine = side === 'shop' ? { shopConfirmedAt: now } : { firmConfirmedAt: now };
      const other = side === 'shop' ? order.firmConfirmedAt : order.shopConfirmedAt;
      // Only the first confirmation is told (005-AC33).
      return other
        ? { change: { ...mine, status: 'done', doneAt: now } }
        : { change: mine, told: { code: side === 'shop' ? 'P81' : 'P80' } };
    }, { action: 'confirm', content: '' });
  }
}
