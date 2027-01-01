import { formatMessage, type Lang, type MessageKey } from './messages.js';
import { parseQuantity, type Unit } from './shop.js';

export const PAYMENTS = ['cash', 'card', 'credit'] as const;
export type Payment = (typeof PAYMENTS)[number];
export const isPayment = (value: unknown): value is Payment => PAYMENTS.includes(value as Payment);

/** `done` is «Успешно», which the system sets from feature 005 on. */
export const ORDER_STATUSES = ['sent', 'accepted', 'cancelled', 'claimed', 'returned', 'done'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CONTACT_APPS = ['whatsapp', 'telegram'] as const;
export type ContactApp = (typeof CONTACT_APPS)[number];

export const REASON_MAX = 500;
export const DELIVERY_DAYS = 7;

/** Why a product comes back: «Кам омад», «Вайрон», «Хато омад» (005-AC13). */
export const CLAIM_REASONS = ['short', 'broken', 'wrong'] as const;
export type ClaimReason = (typeof CLAIM_REASONS)[number];
export const isClaimReason = (value: unknown): value is ClaimReason => CLAIM_REASONS.includes(value as ClaimReason);
export const CLAIM_DAYS = 3;

/** 16 digits, typed with or without spaces; null for anything else. */
export function parseCard(text: string): string | null {
  const digits = text.replace(/\s/g, '');
  return /^\d{16}$/.test(digits) ? digits : null;
}

const plusDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** The days a firm may name (dates in Dushanbe): from today to seven days after the day it accepted (today when accepting now). */
export const deliveryDays = (today: string, acceptedOn: string = today) => ({ first: today, last: plusDays(acceptedOn, DELIVERY_DAYS) });

/** The last day a firm may answer a return sent today; after it the return counts as accepted (005-AC25). */
export const claimAnswerBy = (today: string) => plusDays(today, CLAIM_DAYS);

/** How much of an ordered quantity comes back: a whole number from 1 to it, or null (005-AC16). */
export function claimQuantity(text: string, ordered: number): number | null {
  const quantity = parseQuantity(text);
  return quantity !== null && quantity <= ordered ? quantity : null;
}

const WITH_REASON: readonly MessageKey[] = ['P66', 'P84', 'P91'];

/** The text of a notification. A return or rejection without a reason says nothing about one. */
export function noticeText(code: MessageKey, lang: Lang, values: Record<string, string> = {}) {
  const text = formatMessage(code, lang, values);
  if (!WITH_REASON.includes(code) || values.reason) return text;
  return text.slice(0, text.indexOf(lang === 'tg' ? '. Сабаб:' : '. Причина:'));
}

/** One line of a sent order, as it was at that moment. */
export interface OrderLine {
  id: string; photoId: string; name: string; code: string | null; unit: Unit;
  piecesPerBox: number | null; quantity: number; price: number; sum: number;
}
/** What the screen showed of one line; sent back only to be compared, never counted with. */
export interface Seen { id: string; quantity: number; price: number; pieces: number | null }

/** A row of a list. `name` is the other side. */
export interface OrderRow {
  id: string; number: number; name: string; sentAt: string; total: number; status: OrderStatus; deliveryDay: string | null;
}
export type ClaimState = 'waiting' | 'accepted' | 'rejected' | 'late';
/** One line of a return; `id` is the line of the order. */
export interface ClaimLine {
  id: string; photoId: string; name: string; unit: Unit; piecesPerBox: number | null; quantity: number; reason: ClaimReason; sum: number;
}
/** The shop's return. `total` is what comes back, `rest` what stays; both at the order's own prices. */
export interface Claim {
  state: ClaimState; answerBy: string; comment: string | null; answerReason: string | null;
  total: number; rest: number; lines: ClaimLine[];
}
export interface OrderBase extends OrderRow { version: number; payment: Payment; lines: OrderLine[]; returnReason: string | null; confirmed: Confirmed; claim: Claim | null }
/** Whether each side's confirmation stands now: «Расондам» of the firm, «Гирифтам» of the shop. */
export interface Confirmed { firm: boolean; shop: boolean }
export interface Side { name: string; phone: string }
export interface ShopOrder extends OrderBase {
  firm: Side; shop: Side & { address: string };
  can: { change: boolean; cancel: boolean; confirm: boolean; claim: boolean };
}
export interface FirmOrder extends OrderBase {
  firm: Side; shop: Side & { address: string; lat: number; lng: number; photoId: string | null };
  can: { accept: boolean; day: boolean; return: boolean; confirm: boolean; answer: boolean };
  days: { first: string; last: string } | null;
}
export interface DraftLine {
  id: string; name: string; unit: Unit; quantity: number; photoId: string;
  /** Today's price; null when the product is not sold any more («Дигар нест»). */
  now: { price: number; piecesPerBox: number | null } | null;
  oldPrice?: number;
  oldPieces?: number;
}
export interface OrderDraft { id: string; number: number; version: number; payment: Payment; payments: Payment[]; lines: DraftLine[] }

export interface Notice {
  id: string; code: MessageKey; orderId: string; number: number; name: string;
  day?: string; reason?: string; createdAt: string; read: boolean;
}
