import { normalizePhone, type Lang } from '@farmoish/contracts';
import { ApiError } from './errors.js';

/** Request bodies are untrusted: every field is read through these. */
export const field = (body: unknown, name: string): unknown =>
  typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[name] : undefined;

export function phoneFrom(body: unknown): string {
  const phone = normalizePhone(field(body, 'phone'));
  if (!phone) throw new ApiError(400, 'P02', { field: 'phone' });
  return phone;
}

export const langFrom = (body: unknown): Lang => (field(body, 'lang') === 'ru' ? 'ru' : 'tg');
