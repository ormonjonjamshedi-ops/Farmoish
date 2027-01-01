import type { MessageKey } from './messages.js';

/** Prices are whole dirams, 1 somoni = 100 dirams (ADR-0005). */
export const LIMITS = { name: 100, description: 1000, code: 200, price: 99_999_999, pieces: 10_000 } as const;

export const PRODUCT_FIELDS = ['photo', 'name', 'description', 'code', 'boxPrice', 'piecesPerBox', 'piecePrice', 'discountPrice', 'discountUntil'] as const;
export type ProductField = (typeof PRODUCT_FIELDS)[number];
/** What was typed, as text. `photo` says whether the product will have one. */
export type ProductForm = Record<Exclude<ProductField, 'photo'>, string> & { photo: boolean };

export interface Discount { price: number; until: string }
export interface ProductValue {
  name: string; description: string; code: string | null;
  boxPrice: number | null; piecesPerBox: number | null; piecePrice: number | null; discount: Discount | null;
}
export interface Problem { code: MessageKey; params?: Record<string, string> }
export type ProductCheck = { ok: true; value: ProductValue } | { ok: false; errors: Partial<Record<ProductField, Problem>> };

export interface ProductView extends ProductValue { id: string; photoId: string; hidden: boolean; createdAt: string }

// The database cannot keep this sign.
const NUL = String.fromCharCode(0);

/** A code as it is kept and compared: one line, no spaces at the ends. */
export const cleanCode = (code: string) => code.replaceAll(NUL, '').replace(/[\r\n]/g, '').trim();
const cleanText = (text: string) => text.replaceAll(NUL, '').replace(/\r\n?/g, '\n').trim();
// Signs, as the database counts them.
const length = (text: string) => [...text].length;

/** "1 250,50" or "1250.5" → 125050; null when it is not a price within the limits. */
export function parsePrice(text: string): number | null {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(text.replace(/\s/g, ''));
  if (!match) return null;
  const dirams = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return dirams >= 1 && dirams <= LIMITS.price ? dirams : null;
}

/** 125050 → "1 250,50" */
export const showPrice = (dirams: number) =>
  `${String(Math.floor(dirams / 100)).replace(/\B(?=(\d{3})+$)/g, ' ')},${String(dirams % 100).padStart(2, '0')}`;

/** The date in Dushanbe (UTC+5, no summer time) as YYYY-MM-DD. */
export const dushanbeDay = (time: Date) => new Date(time.getTime() + 5 * 3600_000).toISOString().slice(0, 10);

/** A day the calendar has, as YYYY-MM-DD. */
export const isDay = (text: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(text);
};

/** Every mistake of one product form at once, or the values to keep. The site and the API both use it. */
export function checkProduct(form: ProductForm, today: string): ProductCheck {
  const errors: Partial<Record<ProductField, Problem>> = {};
  const wrong = (field: ProductField, code: MessageKey, params?: Record<string, string>) => { errors[field] = { code, ...(params && { params }) }; };
  const limited = (field: 'name' | 'description' | 'code', text: string) => {
    if (length(text) > LIMITS[field]) wrong(field, 'P38', { max: String(LIMITS[field]) });
    return text;
  };

  if (!form.photo) wrong('photo', 'P10');
  const name = limited('name', cleanText(form.name));
  if (!name) wrong('name', 'P10');
  const description = limited('description', cleanText(form.description));
  const code = limited('code', cleanCode(form.code)) || null;

  const typed = {
    box: form.boxPrice.trim(), piece: form.piecePrice.trim(), pieces: form.piecesPerBox.trim(),
    discount: form.discountPrice.trim(), until: form.discountUntil.trim(),
  };
  const price = (field: ProductField, text: string) => {
    if (!text) return null;
    const dirams = parsePrice(text);
    if (dirams === null) wrong(field, 'P33');
    return dirams;
  };
  const boxPrice = price('boxPrice', typed.box);
  const piecePrice = price('piecePrice', typed.piece);
  if (!typed.box && !typed.piece) wrong('boxPrice', 'P32');

  let piecesPerBox: number | null = null;
  if (typed.box) {
    const pieces = /^\d{1,5}$/.test(typed.pieces) ? Number(typed.pieces) : 0;
    if (pieces >= 1 && pieces <= LIMITS.pieces) piecesPerBox = pieces;
    else wrong('piecesPerBox', 'P34');
  }

  let discount: Discount | null = null;
  if (typed.discount) {
    const dirams = price('discountPrice', typed.discount);
    if (!isDay(typed.until) || typed.until < today) wrong('discountUntil', 'P36');
    if (!typed.box) wrong('discountPrice', 'P39');
    else if (dirams !== null && boxPrice !== null && dirams >= boxPrice) wrong('discountPrice', 'P35');
    if (dirams !== null) discount = { price: dirams, until: typed.until };
  } else if (typed.until) wrong('discountPrice', 'P10');

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, description, code, boxPrice, piecesPerBox, piecePrice, discount } };
}
