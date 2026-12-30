import { boolean, doublePrecision, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true });
const id = () => uuid('id').primaryKey().defaultRandom();

export type Role = 'firm' | 'shop' | 'admin';
export type Status = 'pending' | 'approved' | 'rejected';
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
  kind: text('kind').$type<'document' | 'photo'>().notNull(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  storedName: text('stored_name').notNull(),
  originalName: text('original_name').notNull(),
});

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
