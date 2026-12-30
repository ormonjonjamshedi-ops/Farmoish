/** Nine digits after +992, with or without spaces and the prefix. Null when it is not a full number. */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const digits = input.replace(/[\s()-]/g, '').replace(/^\+992/, '');
  return /^\d{9}$/.test(digits) ? `+992${digits}` : null;
}
