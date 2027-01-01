import { normalizePhone, type Lang } from '@farmoish/contracts';
import { ApiError } from './errors.js';

/** Request bodies are untrusted: every field is read through these. */
export const field = (body: unknown, name: string): unknown =>
  typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[name] : undefined;

/** A string or a number as text. Anything else was meant as neither, and some of it cannot even be turned into text. */
export const textOf = (value: unknown): string => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');

export function phoneFrom(body: unknown): string {
  const phone = normalizePhone(field(body, 'phone'));
  if (!phone) throw new ApiError(400, 'P02', { field: 'phone' });
  return phone;
}

export const langFrom = (body: unknown): Lang => (field(body, 'lang') === 'ru' ? 'ru' : 'tg');
