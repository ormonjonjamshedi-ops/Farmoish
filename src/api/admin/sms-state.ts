import type { accounts } from '../db/schema.js';

type Account = typeof accounts.$inferSelect;
const STUCK_MS = 60_000;

/** A message still "sending" after a minute was lost in a crash, so the admin hears of it (plan: SMS order). */
export const smsFailed = (a: Account, now: Date) =>
  a.smsState === 'failed' || (a.smsState === 'sending' && now.getTime() - (a.smsStartedAt?.getTime() ?? 0) > STUCK_MS);

/** Again for a rejection, and for an approval until the user has chosen an own password (AC63, AC64). */
export const canResend = (a: Account) => a.status === 'rejected' || (a.status === 'approved' && a.passwordIsTemporary);
