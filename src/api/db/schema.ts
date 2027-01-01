import type { ClaimReason, ClaimState, ContactApp, MessageKey, OrderStatus, Payment, Unit } from '@farmoish/contracts';
import { sql } from 'drizzle-orm';
import { bigint, boolean, check, date, doublePrecision, index, integer, pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true });
const id = () => uuid('id').primaryKey().defaultRandom();

export type Role = 'firm' | 'shop' | 'admin';
export type Status = 'pending' | 'approved' | 'rejected' | 'blocked';
export type SmsState = 'none' | 'sending' | 'sent' | 'failed';
export type CodePurpose = 'register' | 'reset' | 'admin_login';
export type TicketKind = 'register' | 'login' | 'reset';

export const accounts = pgTable('accounts', {
  id: id(),
  phone: text('phone').notNull().unique(),
  role: text('role').$type<Role>().notNull(),
  status: text('status').$type<Status>().notNull(),
  name: text('name').notNull(),
  size: text('size').$type<'small' | 'large'>(),
  address: text('address'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  rejectReason: text('reject_reason'),
  blockReason: text('block_reason'),
  /** A firm's card, and the WhatsApp or Telegram number a receipt goes to (R-046). */
  cardNumber: text('card_number'),
  contactApp: text('contact_app').$type<ContactApp>(),
  contactPhone: text('contact_phone'),
  lang: text('lang').$type<'tg' | 'ru'>(),
  passwordHash: text('password_hash'),
  passwordIsTemporary: boolean('password_is_temporary').notNull().default(false),
  smsState: text('sms_state').$type<SmsState>().notNull().default('none'),
  smsStartedAt: time('sms_started_at'),
  submittedAt: time('submitted_at').notNull(),
  decidedAt: time('decided_at'),
});

export const files = pgTable('files', {
  id: id(),
  accountId: uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<'document' | 'photo' | 'product' | 'logo'>().notNull(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  storedName: text('stored_name').notNull(),
  originalName: text('original_name').notNull(),
  /** The small copy of a product photo or a logo (ADR-0006). */
  smallName: text('small_name'),
}, (table) => [uniqueIndex('files_one_logo').on(table.accountId).where(sql`${table.kind} = 'logo'`)]);

export const products = pgTable('products', {
  id: id(),
  firmId: uuid('firm_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  /** Made by the form when it opens: the same form twice is one product (002-AC37). */
  formKey: uuid('form_key').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  code: text('code'),
  photoId: uuid('photo_id').notNull().references(() => files.id),
  boxPrice: integer('box_price'),
  piecesPerBox: integer('pieces_per_box'),
  piecePrice: integer('piece_price'),
  discountPrice: integer('discount_price'),
  discountUntil: date('discount_until', { mode: 'string' }),
  hidden: boolean('hidden').notNull().default(false),
  createdAt: time('created_at').notNull(),
}, (table) => [
  unique('products_code').on(table.firmId, table.code),
  unique('products_form').on(table.firmId, table.formKey),
  index('products_list').on(table.firmId, table.createdAt),
  check('products_a_price', sql`${table.boxPrice} is not null or ${table.piecePrice} is not null`),
  check('products_pieces', sql`(${table.boxPrice} is null) = (${table.piecesPerBox} is null)`),
  check('products_discount', sql`(${table.discountPrice} is null) = (${table.discountUntil} is null) and (${table.discountPrice} is null or (${table.boxPrice} is not null and ${table.discountPrice} < ${table.boxPrice}))`),
]);

/** A basket is the shop's lines of one firm; prices are read from the product each time (ADR-0008). */
export const basketLines = pgTable('basket_lines', {
  id: id(),
  shopId: uuid('shop_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  firmId: uuid('firm_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  /** Empty when the product was deleted. */
  productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
  unit: text('unit').$type<'box' | 'piece'>().notNull(),
  quantity: integer('quantity').notNull(),
  /** What the shop last saw: only for the notices and to name a product that is gone. */
  seenPrice: integer('seen_price').notNull(),
  seenPieces: integer('seen_pieces'),
  name: text('name').notNull(),
  createdAt: time('created_at').notNull(),
}, (table) => [
  unique('basket_lines_one').on(table.shopId, table.productId, table.unit),
  index('basket_lines_list').on(table.shopId, table.firmId, table.createdAt),
  check('basket_lines_unit', sql`${table.unit} in ('box', 'piece')`),
  check('basket_lines_quantity', sql`${table.quantity} between 1 and 10000`),
]);

/** The keys of adds already done, so one tap adds once (003-AC19). */
export const basketAdds = pgTable('basket_adds', {
  shopId: uuid('shop_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  key: uuid('key').notNull(),
  createdAt: time('created_at').notNull(),
}, (table) => [primaryKey({ columns: [table.shopId, table.key] })]);

/** A copy of what was sent (ADR-0010). Nothing here follows the product after sending. */
export const orders = pgTable('orders', {
  id: id(),
  number: integer('number').notNull().unique(),
  shopId: uuid('shop_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  firmId: uuid('firm_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  /** Made by the basket page: one send, one order (004-AC12). */
  sendKey: uuid('send_key').notNull(),
  status: text('status').$type<OrderStatus>().notNull(),
  payment: text('payment').$type<Payment>().notNull(),
  total: bigint('total', { mode: 'number' }).notNull(),
  /** Every change raises it; an action names the version it saw. */
  version: integer('version').notNull().default(1),
  sentAt: time('sent_at').notNull(),
  acceptedOn: date('accepted_on', { mode: 'string' }),
  deliveryDay: date('delivery_day', { mode: 'string' }),
  returnReason: text('return_reason'),
  doneAt: time('done_at'),
  /** «Расондам» and «Гирифтам»; an answer to a return clears them (R-025). */
  firmConfirmedAt: time('firm_confirmed_at'),
  shopConfirmedAt: time('shop_confirmed_at'),
  /** The shop's return (plan D4): one per order, its goods are in order_claim_lines. */
  claimState: text('claim_state').$type<ClaimState>(),
  claimAnswerBy: date('claim_answer_by', { mode: 'string' }),
  claimComment: text('claim_comment'),
  claimAnswerReason: text('claim_answer_reason'),
}, (table) => [
  unique('orders_send').on(table.shopId, table.sendKey),
  index('orders_of_shop').on(table.shopId, table.sentAt),
  index('orders_of_firm').on(table.firmId, table.sentAt),
  check('orders_status', sql`${table.status} in ('sent', 'accepted', 'claimed', 'cancelled', 'returned', 'done')`),
  check('orders_claim_state', sql`${table.claimState} in ('waiting', 'accepted', 'rejected', 'late')`),
  check('orders_claim', sql`(${table.claimState} is null) = (${table.claimAnswerBy} is null)`),
  check('orders_payment', sql`${table.payment} in ('cash', 'card', 'credit')`),
  check('orders_number', sql`${table.number} between 100000 and 999999`),
]);

export const orderLines = pgTable('order_lines', {
  id: id(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  place: integer('place').notNull(),
  /** Empty when the product was deleted. */
  productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
  photoId: uuid('photo_id').notNull().references(() => files.id),
  name: text('name').notNull(),
  code: text('code'),
  unit: text('unit').$type<Unit>().notNull(),
  piecesPerBox: integer('pieces_per_box'),
  quantity: integer('quantity').notNull(),
  price: integer('price').notNull(),
}, (table) => [
  index('order_lines_of').on(table.orderId, table.place),
  check('order_lines_unit', sql`${table.unit} in ('box', 'piece')`),
  check('order_lines_quantity', sql`${table.quantity} between 1 and 10000`),
]);

/** What the shop sends back of one line (ADR-0013). */
export const orderClaimLines = pgTable('order_claim_lines', {
  lineId: uuid('line_id').primaryKey().references(() => orderLines.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull(),
  reason: text('reason').$type<ClaimReason>().notNull(),
}, (table) => [
  index('order_claim_lines_of').on(table.orderId),
  check('order_claim_lines_quantity', sql`${table.quantity} between 1 and 10000`),
  check('order_claim_lines_reason', sql`${table.reason} in ('short', 'broken', 'wrong')`),
]);

/** Each confirmation, return and answer to it, so that a repeat is recognised (ADR-0014). */
export const orderMoves = pgTable('order_moves', {
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  /** The version the move made, and the one its page had seen. */
  version: integer('version').notNull(),
  seen: integer('seen').notNull(),
  side: text('side').$type<'firm' | 'shop'>().notNull(),
  action: text('action').$type<'confirm' | 'claim' | 'accept' | 'reject'>().notNull(),
  content: text('content').notNull(),
  at: time('at').notNull(),
}, (table) => [
  primaryKey({ columns: [table.orderId, table.version] }),
  check('order_moves_side', sql`${table.side} in ('firm', 'shop')`),
  check('order_moves_action', sql`${table.action} in ('confirm', 'claim', 'accept', 'reject')`),
]);

export const notices = pgTable('notices', {
  id: id(),
  accountId: uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  code: text('code').$type<MessageKey>().notNull(),
  day: date('day', { mode: 'string' }),
  reason: text('reason'),
  createdAt: time('created_at').notNull(),
  readAt: time('read_at'),
}, (table) => [index('notices_of').on(table.accountId, table.createdAt)]);

export const phoneCodes = pgTable('phone_codes', {
  id: id(),
  phone: text('phone').notNull(),
  purpose: text('purpose').$type<CodePurpose>().notNull(),
  codeHmac: text('code_hmac').notNull(),
  counted: boolean('counted').notNull().default(true),
  wrongTries: integer('wrong_tries').notNull().default(0),
  createdAt: time('created_at').notNull(),
  expiresAt: time('expires_at').notNull(),
  usedAt: time('used_at'),
  cancelledAt: time('cancelled_at'),
}, (table) => [index('phone_codes_lookup').on(table.phone, table.purpose, table.createdAt)]);

export const loginAttempts = pgTable('login_attempts', {
  phone: text('phone').primaryKey(),
  wrongInARow: integer('wrong_in_a_row').notNull().default(0),
  lockedUntil: time('locked_until'),
});

export const tickets = pgTable('tickets', {
  tokenHash: text('token_hash').primaryKey(),
  kind: text('kind').$type<TicketKind>().notNull(),
  phone: text('phone').notNull(),
  expiresAt: time('expires_at').notNull(),
  usedAt: time('used_at'),
});

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  accountId: uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  createdAt: time('created_at').notNull(),
  endsAt: time('ends_at').notNull(),
  revokedAt: time('revoked_at'),
});
