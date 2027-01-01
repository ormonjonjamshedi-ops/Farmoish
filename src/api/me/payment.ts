import { CONTACT_APPS, normalizePhone, parseCard, type ContactApp } from '@farmoish/contracts';
import { ApiError } from '../errors.js';
import { field } from '../input.js';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** A firm's card and receipt number as typed; an empty field removes what was kept (004-AC1). */
export function paymentFrom(body: unknown) {
  const card = text(field(body, 'card'));
  const cardNumber = card ? parseCard(card) : null;
  if (card && !cardNumber) throw new ApiError(400, 'P60', { field: 'card' });
  const phone = text(field(body, 'phone'));
  if (!phone) return { cardNumber, contactApp: null, contactPhone: null };
  const contactPhone = normalizePhone(phone);
  if (!contactPhone) throw new ApiError(400, 'P02', { field: 'phone' });
  const contactApp = field(body, 'app') as ContactApp;
  if (!CONTACT_APPS.includes(contactApp)) throw new ApiError(400, 'P10', { field: 'app' });
  return { cardNumber, contactApp, contactPhone };
}
