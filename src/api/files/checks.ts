import { ApiError } from '../errors.js';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_DOCUMENTS = 3;

export interface Upload { buffer: Buffer; originalname: string; size: number }
export type Mime = 'image/jpeg' | 'image/png' | 'application/pdf';
export interface CheckedFile extends Upload { mime: Mime }

const SIGNATURES: [Mime, number[]][] = [
  ['image/jpeg', [0xff, 0xd8, 0xff]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['application/pdf', [...Buffer.from('%PDF-')]],
];

/** The type comes from the first bytes of the content, never from the name or what the browser says (plan D9). */
const sniff = (buffer: Buffer) => SIGNATURES.find(([, head]) => head.every((byte, i) => buffer[i] === byte))?.[0];

function checked(file: Upload, allowed: Mime[]): CheckedFile | null {
  const mime = sniff(file.buffer);
  return mime && allowed.includes(mime) && file.size <= MAX_FILE_BYTES ? { ...file, mime } : null;
}

export function checkDocuments(files: Upload[]): CheckedFile[] {
  const result = files.map((file) => checked(file, ['image/jpeg', 'image/png', 'application/pdf']));
  if (files.length > MAX_DOCUMENTS || result.includes(null)) throw new ApiError(400, 'P11', { field: 'documents' });
  return result as CheckedFile[];
}

export function checkPhoto(file: Upload): CheckedFile {
  const result = checked(file, ['image/jpeg', 'image/png']);
  if (!result) throw new ApiError(400, 'P12', { field: 'photo' });
  return result;
}
