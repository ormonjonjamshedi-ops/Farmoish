import type { Payment } from './order.js';
import type { ProductView } from './product.js';

/** What a shop orders by. There is no other unit. */
export const UNITS = ['box', 'piece'] as const;
export type Unit = (typeof UNITS)[number];
export const isUnit = (value: unknown): value is Unit => UNITS.includes(value as Unit);

export const MAX_QUANTITY = 10_000;

/** "1 000" → 1000; null when it is not a whole number from 1 to 10 000. */
export function parseQuantity(text: string): number | null {
  const digits = text.replace(/\s/g, '');
  const quantity = /^\d{1,5}$/.test(digits) ? Number(digits) : 0;
  return quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
}

/** A product as a shop gets it: nothing about hiding or when it was added. */
export type ShopProduct = Omit<ProductView, 'hidden' | 'createdAt'>;

/** Today's price of one unit in dirams; null when the product is not sold by it. A discount counts for the box. */
export const unitPrice = (product: ShopProduct, unit: Unit) =>
  unit === 'piece' ? product.piecePrice : product.boxPrice === null ? null : product.discount?.price ?? product.boxPrice;

export interface ShopFirm { id: string; name: string; logoId: string | null }
export interface ShopFirmPage { firm: ShopFirm & { phone: string }; items: ShopProduct[] }
export interface ShopProductPage { product: ShopProduct; firm: ShopFirm; inBasket: Record<Unit, number> }

/** One line of a basket. `product: null` means it is not sold any more («Дигар нест»). */
export interface BasketLine {
  id: string; unit: Unit; quantity: number; name: string;
  product: { id: string; photoId: string; price: number; sum: number; piecesPerBox: number | null } | null;
  /** The price the shop saw, when today's differs (П-42). */
  oldPrice?: number;
  /** The pieces per box the shop saw, when they differ (П-45). */
  oldPieces?: number;
}
export interface Basket { firm: ShopFirm; lines: BasketLine[]; total: number; payments: Payment[] }
export interface BasketSummary { firm: ShopFirm; lines: number; total: number }
