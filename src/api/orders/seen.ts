import { parseQuantity, type MessageKey, type Seen } from '@farmoish/contracts';
import { UUID } from '../admin/queries.js';
import { ApiError } from '../errors.js';
import { field } from '../input.js';

/**
 * What the screen showed, as it came. It is only compared with the database (plan D3): `changed` is the
 * message for a list that cannot be read, which is a difference like any other.
 */
export function seenFrom(body: unknown, changed: MessageKey): Seen[] {
  const list = field(body, 'seen');
  if (!Array.isArray(list) || list.length > 1000) throw new ApiError(409, changed);
  const seen = list.map((item) => {
    const id = field(item, 'id');
    const quantity = parseQuantity(String(field(item, 'quantity') ?? ''));
    if (typeof id !== 'string' || !UUID.test(id)) throw new ApiError(409, changed);
    if (quantity === null) throw new ApiError(400, 'P44', { field: 'quantity' });
    return { id, quantity, price: Number(field(item, 'price')), pieces: (field(item, 'pieces') ?? null) as number | null };
  });
  if (new Set(seen.map((s) => s.id)).size !== seen.length) throw new ApiError(409, changed);
  return seen;
}

/** Whether the screen showed exactly these lines with these numbers. */
export function sameAsSeen(seen: Seen[], now: Seen[]) {
  const shown = new Map(seen.map((s) => [s.id, s]));
  return seen.length === now.length && now.every((line) => {
    const was = shown.get(line.id);
    return was && was.quantity === line.quantity && was.price === line.price && was.pieces === line.pieces;
  });
}
