import { randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { BrowserContext } from '@playwright/test';
import type pg from 'pg';
import { hashToken } from '../src/api/access/token.js';
import { hashPassword } from '../src/api/auth/passwords.js';

// pg belongs to the API's workspace; its CommonJS build is loaded as it is.
const { Pool } = createRequire(import.meta.url)('pg') as typeof pg;
export const db = new Pool({ connectionString: 'postgres://farmoish@127.0.0.1:54329/farmoish_e2e', max: 2, allowExitOnIdle: true });

/** Numbers the test SMS service refuses start with this (src/tools/e2e-api.mjs). */
const REFUSED = '50';
const digits = (n: number) => Array.from(randomBytes(n), (b) => b % 10).join('');
/** Nine digits no other test uses. */
export const newPhone = () => `90${digits(7)}`;
export const refusedPhone = () => `${REFUSED}${digits(7)}`;

export interface Given {
  phone: string; role: 'firm' | 'shop' | 'admin'; status: 'pending' | 'approved' | 'rejected' | 'blocked'; name: string; size: 'small' | 'large';
  address: string; lat: number; lng: number; reason: string; blockReason: string; lang: 'tg' | 'ru'; password: string; temporary: boolean; smsState: string; submittedAt: Date; decidedAt: Date;
}

/** An account or request put straight into the database. */
export async function givenAccount(change: Partial<Given> = {}) {
  const a = { phone: newPhone(), role: 'shop', status: 'approved', name: 'Мағозаи «Баракат»', temporary: false, smsState: 'sent', submittedAt: new Date(), ...change };
  const shop = a.role === 'shop' ? { address: 'Душанбе, кӯчаи Рӯдакӣ 84', lat: 38.56, lng: 68.79 } : {};
  const { rows } = await db.query<{ id: string }>(
    `insert into accounts (phone, role, status, name, size, address, lat, lng, reject_reason, lang, password_hash, password_is_temporary, sms_state, submitted_at, decided_at, block_reason)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`,
    [`+992${a.phone}`, a.role, a.status, a.name, a.size, a.address ?? shop.address, a.lat ?? shop.lat, a.lng ?? shop.lng, a.reason, a.lang,
      a.password && (await hashPassword(a.password)), a.temporary, a.smsState, a.submittedAt, a.decidedAt ?? (a.status === 'pending' ? null : new Date()), a.blockReason ?? (a.status === 'blocked' ? 'Ҳуҷҷат кӯҳна шуд' : null)],
  );
  return { ...a, id: rows[0]!.id };
}

export async function givenFile(accountId: string, kind: 'document' | 'photo', name = 'patent.jpg') {
  const stored = randomUUID();
  await mkdir('.local/e2e-files', { recursive: true });
  await copyFile('e2e/files/shop.jpg', `.local/e2e-files/${stored}`);
  const { rows } = await db.query<{ id: string }>(
    `insert into files (account_id, kind, mime, bytes, stored_name, original_name) values ($1,$2,'image/jpeg',10,$3,$4) returning id`,
    [accountId, kind, stored, name],
  );
  return rows[0]!.id;
}

/** Signs a browser in without the login screen. */
export async function signIn(context: BrowserContext, accountId: string, endsAt = new Date(Date.now() + 3600_000)) {
  const token = randomBytes(32).toString('base64url');
  await db.query('insert into sessions (token_hash, account_id, created_at, ends_at) values ($1,$2,now(),$3)', [hashToken(token), accountId, endsAt]);
  await context.addCookies([{ name: 'sid', value: token, url: 'http://localhost:3100', httpOnly: true, sameSite: 'Lax' }]);
}

export const givenSignedIn = async (context: BrowserContext, change: Partial<Given> = {}) => {
  const account = await givenAccount(change);
  await signIn(context, account.id);
  return account;
};

export async function smsTo(phone: string): Promise<string[]> {
  const log = await readFile('.local/e2e-sms.log', 'utf8').catch(() => '');
  return log.split('\n').map((line) => line.split('\t')).filter((line) => line[1] === `+992${phone}`).map((line) => line[2]!);
}

/** The code in the last SMS to the number. */
export async function lastCode(phone: string) {
  return (await smsTo(phone)).at(-1)!.match(/\d{6}/)![0];
}

/** Puts `seconds` between now and the codes already asked for, as if that time had passed. */
export const ageCodes = (phone: string, seconds: number) => db.query(
  `update phone_codes set created_at = created_at - make_interval(secs => $2), expires_at = expires_at - make_interval(secs => $2) where phone = $1`, [`+992${phone}`, seconds]);

/** A number that has already asked for five codes today. */
export const fiveCodesToday = (phone: string, purpose: 'register' | 'reset' | 'admin_login') => db.query(
  `insert into phone_codes (phone, purpose, code_hmac, created_at, expires_at)
   select $1, $2, repeat('0', 64), now() - make_interval(hours => n), now() - make_interval(hours => n) from generate_series(1, 5) n`, [`+992${phone}`, purpose]);

export interface GivenProduct { name: string; code: string | null; description: string; boxPrice: number | null; piecesPerBox: number | null; piecePrice: number | null; discountPrice: number | null; discountUntil: string | null; hidden: boolean; minutesAgo: number }

/** A product with its photo, put straight into the database. Prices are dirams. */
export async function givenProduct(firmId: string, change: Partial<GivenProduct> = {}) {
  const p = { name: 'Равған 5 л', code: null, description: '', boxPrice: null, piecesPerBox: null, piecePrice: 1250, discountPrice: null, discountUntil: null, hidden: false, minutesAgo: 0, ...change };
  const stored = randomUUID();
  await mkdir('.local/e2e-files', { recursive: true });
  await copyFile('e2e/files/shop.jpg', `.local/e2e-files/${stored}`);
  const file = await db.query<{ id: string }>(
    `insert into files (account_id, kind, mime, bytes, stored_name, small_name, original_name) values ($1,'product','image/webp',10,$2,$2,'photo.webp') returning id`, [firmId, stored]);
  const { rows } = await db.query<{ id: string }>(
    `insert into products (firm_id, form_key, name, description, code, photo_id, box_price, pieces_per_box, piece_price, discount_price, discount_until, hidden, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now() - make_interval(mins => $13)) returning id`,
    [firmId, randomUUID(), p.name, p.description, p.code, file.rows[0]!.id, p.boxPrice, p.piecesPerBox, p.piecePrice, p.discountPrice, p.discountUntil, p.hidden, p.minutesAgo]);
  return { ...p, id: rows[0]!.id, photoId: file.rows[0]!.id };
}

/** A firm's logo, put straight into the database. */
export async function givenLogo(firmId: string) {
  const stored = randomUUID();
  await mkdir('.local/e2e-files', { recursive: true });
  await copyFile('e2e/files/shop.jpg', `.local/e2e-files/${stored}`);
  const { rows } = await db.query<{ id: string }>(
    `insert into files (account_id, kind, mime, bytes, stored_name, small_name, original_name) values ($1,'logo','image/webp',10,$2,$2,'logo.webp') returning id`, [firmId, stored]);
  return rows[0]!.id;
}

/** A line of a shop's basket, put straight into the database. */
export async function givenLine(shopId: string, firmId: string, product: { id: string; name: string }, change: { unit?: 'box' | 'piece'; quantity?: number; seenPrice?: number; seenPieces?: number | null } = {}) {
  const l = { unit: 'piece', quantity: 1, seenPrice: 1250, seenPieces: null, ...change };
  const { rows } = await db.query<{ id: string }>(
    `insert into basket_lines (shop_id, firm_id, product_id, unit, quantity, seen_price, seen_pieces, name, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8,now()) returning id`,
    [shopId, firmId, product.id, l.unit, l.quantity, l.seenPrice, l.seenPieces, product.name]);
  return rows[0]!.id;
}

/** A firm's card and WhatsApp number, put straight into the database; `null` takes them away. */
export const givenCard = (firmId: string, card: string | null = '1234567890123456') => db.query(
  `update accounts set card_number = $2, contact_app = $3, contact_phone = $4 where id = $1`, [firmId, card, card && 'whatsapp', card && '+992900112233']);

export const ordersOf = async (shopId: string) => (await db.query<{ id: string; number: number; payment: string; total: string; status: string }>(
  'select id, number, payment, total, status from orders where shop_id = $1 order by sent_at', [shopId])).rows;
export const linesOf = async (shopId: string) => (await db.query<{ product_id: string; quantity: number }>(
  'select product_id, quantity from basket_lines where shop_id = $1', [shopId])).rows;

let orderNumber = 200_000 + Math.floor(Math.random() * 500_000);
export interface GivenOrder { status: 'sent' | 'accepted' | 'claimed' | 'cancelled' | 'returned' | 'done'; doneAt: Date | null; payment: 'cash' | 'card' | 'credit'; deliveryDay: string | null; acceptedOn: string | null; returnReason: string | null; minutesAgo: number }
export interface GivenOrderLine { id: string; photoId: string; name: string; code?: string | null; unit?: 'box' | 'piece'; piecesPerBox?: number | null; quantity?: number; price?: number }

/** An order as it would be after sending, put straight into the database. */
export async function givenOrder(shopId: string, firmId: string, products: GivenOrderLine[], change: Partial<GivenOrder> = {}) {
  const o = { status: 'sent', payment: 'cash', deliveryDay: null, acceptedOn: null, returnReason: null, minutesAgo: 0, doneAt: null, ...change };
  const lines = products.map((p) => ({ code: null, unit: 'piece', piecesPerBox: null, quantity: 2, price: 1250, ...p }));
  const number = (orderNumber += 1);
  const { rows } = await db.query<{ id: string }>(
    `insert into orders (number, shop_id, firm_id, send_key, status, payment, total, sent_at, accepted_on, delivery_day, return_reason, done_at)
     values ($1,$2,$3,$4,$5,$6,$7, now() - make_interval(mins => $8), $9, $10, $11, $12) returning id`,
    [number, shopId, firmId, randomUUID(), o.status, o.payment, lines.reduce((sum, l) => sum + l.price * l.quantity, 0), o.minutesAgo, o.acceptedOn, o.deliveryDay, o.returnReason, o.doneAt]);
  for (const [place, l] of lines.entries()) {
    await db.query(
      `insert into order_lines (order_id, place, product_id, photo_id, name, code, unit, pieces_per_box, quantity, price) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [rows[0]!.id, place, l.id, l.photoId, l.name, l.code, l.unit, l.piecesPerBox, l.quantity, l.price]);
  }
  return { id: rows[0]!.id, number };
}

/** A notification, put straight into the database, with whole milliseconds like the API writes them: its clock knows no smaller part. */
export const givenNotice = (accountId: string, orderId: string, code: string, change: { day?: string; reason?: string; minutesAgo?: number; read?: boolean } = {}) => db.query(
  `insert into notices (account_id, order_id, code, day, reason, created_at, read_at) values ($1,$2,$3,$4,$5, date_trunc('milliseconds', now()) - make_interval(mins => $6), case when $7 then now() end)`,
  [accountId, orderId, code, change.day ?? null, change.reason ?? null, change.minutesAgo ?? 0, change.read ?? false]);

/** «Расондам» or «Гирифтам» of a side, put straight into the database. */
export const givenConfirmed = (orderId: string, side: 'firm' | 'shop') => db.query(`update orders set ${side}_confirmed_at = now() where id = $1`, [orderId]);

export interface GivenClaim {
  state?: 'waiting' | 'accepted' | 'rejected' | 'late'; answerBy: string; comment?: string; answerReason?: string;
  /** By the place of the line in the order. */
  lines: { place: number; quantity: number; reason?: 'short' | 'broken' | 'wrong' }[];
}
/** A shop's return as the API would leave it, put straight into the database. The order's status and sum are the caller's. */
export async function givenClaim(orderId: string, claim: GivenClaim) {
  await db.query('update orders set claim_state = $2, claim_answer_by = $3, claim_comment = $4, claim_answer_reason = $5 where id = $1',
    [orderId, claim.state ?? 'waiting', claim.answerBy, claim.comment ?? null, claim.answerReason ?? null]);
  for (const line of claim.lines) {
    await db.query(
      `insert into order_claim_lines (order_id, line_id, quantity, reason) select $1, id, $3, $4 from order_lines where order_id = $1 and place = $2`,
      [orderId, line.place, line.quantity, line.reason ?? 'broken']);
  }
}
