import { z } from 'zod';

export const TEXT_MAX = 200;

/** A required one-line text: trimmed, not empty, at most 200 characters. */
export const textField = z.string().trim().min(1).max(TEXT_MAX);

export const location = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_DOCUMENTS = 3;
