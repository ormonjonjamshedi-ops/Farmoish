import { deliveryDays, type OrderStatus } from '@farmoish/contracts';

export interface State {
  status: OrderStatus; acceptedOn: string | null; deliveryDay: string | null;
  firmConfirmedAt: Date | null; shopConfirmedAt: Date | null;
}

/** The promised day is over once today (in Dushanbe) is later than it (plan D9). */
const over = (order: State, today: string) => order.deliveryDay !== null && today > order.deliveryDay;

/** Who may do what, and when. The pages show the buttons from it and the actions obey it. */
export const shopMay = (order: State, today: string) => ({
  change: order.status === 'sent',
  cancel: order.status === 'sent' || (order.status === 'accepted' && over(order, today)),
  confirm: order.status === 'accepted' && !order.shopConfirmedAt,
});
export const firmMay = (order: State, today: string) => ({
  accept: order.status === 'sent',
  day: order.status === 'accepted' && !over(order, today),
  return: order.status === 'sent' || order.status === 'accepted',
  confirm: order.status === 'accepted' && !order.firmConfirmedAt,
});

/** The days the firm may name now; null when it may name none. */
export function daysFor(order: State, today: string) {
  const may = firmMay(order, today);
  if (may.accept) return deliveryDays(today);
  return may.day ? deliveryDays(today, order.acceptedOn!) : null;
}
