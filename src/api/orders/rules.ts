import { deliveryDays, type ClaimState, type OrderStatus } from '@farmoish/contracts';

export interface State {
  status: OrderStatus; acceptedOn: string | null; deliveryDay: string | null;
  firmConfirmedAt: Date | null; shopConfirmedAt: Date | null; claimState: ClaimState | null; claimAnswerBy: string | null;
}

/** The promised day is over once today (in Dushanbe) is later than it (plan D9). */
const over = (order: State, today: string) => order.deliveryDay !== null && today > order.deliveryDay;

/** Anyone has confirmed, or the shop has returned goods: the day stays and nothing is cancelled (005-AC8, AC11). */
const touched = (order: State) => Boolean(order.firmConfirmedAt || order.shopConfirmedAt || order.claimState);

/** Who may do what, and when. The pages show the buttons from it and the actions obey it. */
export const shopMay = (order: State, today: string) => ({
  change: order.status === 'sent',
  cancel: order.status === 'sent' || (order.status === 'accepted' && over(order, today) && !touched(order)),
  confirm: order.status === 'accepted' && !order.shopConfirmedAt,
  claim: order.status === 'accepted' && !order.claimState,
});
export const firmMay = (order: State, today: string) => ({
  accept: order.status === 'sent',
  day: order.status === 'accepted' && !over(order, today) && !touched(order),
  return: (order.status === 'sent' || order.status === 'accepted') && !order.shopConfirmedAt && !order.claimState,
  confirm: order.status === 'accepted' && !order.firmConfirmedAt,
  answer: order.status === 'claimed' && today <= order.claimAnswerBy!,
});

/** The days the firm may name now; null when it may name none. */
export function daysFor(order: State, today: string) {
  const may = firmMay(order, today);
  if (may.accept) return deliveryDays(today);
  return may.day ? deliveryDays(today, order.acceptedOn!) : null;
}
