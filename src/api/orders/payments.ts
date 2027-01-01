import type { Payment } from '@farmoish/contracts';

/** What a shop may choose with this firm: «ба карта» only when the money and the receipt both have a way (D8). */
export const paymentsOf = (firm: { cardNumber: string | null; contactPhone: string | null }): Payment[] =>
  firm.cardNumber && firm.contactPhone ? ['cash', 'card', 'credit'] : ['cash', 'credit'];
