import type { Upload } from '../files/checks.js';

const sample = (head: number[], size: number) => {
  const buffer = Buffer.alloc(Math.max(size, head.length));
  buffer.set(head);
  return buffer;
};
export const jpeg = (size = 64) => sample([0xff, 0xd8, 0xff, 0xe0], size);
export const png = (size = 64) => sample([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], size);
export const pdf = (size = 64) => sample([...Buffer.from('%PDF-1.7')], size);
export const upload = (buffer: Buffer, originalname = 'file'): Upload => ({ buffer, originalname, size: buffer.length });
