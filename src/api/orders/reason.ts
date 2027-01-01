import { ApiError } from '../errors.js';
import { field } from '../input.js';

/** A reason as typed, without the sign the database cannot keep; null when there is none. Too long is P38. */
export function reasonFrom(body: unknown, max: number): string | null {
  const value = field(body, 'reason');
  const text = typeof value === 'string' ? value.replaceAll(String.fromCharCode(0), '').trim() : '';
  // Signs, as the database counts them.
  if ([...text].length > max) throw new ApiError(400, 'P38', { field: 'reason', params: { max: String(max) } });
  return text || null;
}
