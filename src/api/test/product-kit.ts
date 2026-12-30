import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { TestApp } from './harness.js';

export const realPicture = () => sharp({ create: { width: 60, height: 40, channels: 3, background: '#36c' } }).png().toBuffer();

export const productFields = (change: Record<string, string> = {}) => ({
  key: randomUUID(), name: 'Равған 5 л', description: '', code: '', boxPrice: '', piecesPerBox: '', piecePrice: '12,50', discountPrice: '', discountUntil: '', ...change,
});

/** The multipart form of a product. `photo: null` sends none. */
export async function productForm(change: Record<string, string> = {}, photo?: Buffer | null) {
  const form = new FormData();
  for (const [name, value] of Object.entries(productFields(change))) form.append(name, value);
  if (photo !== null) form.append('photo', new Blob([new Uint8Array(photo ?? (await realPicture()))]), 'photo.png');
  return form;
}

export const addProduct = async (t: TestApp, cookie: string, change: Record<string, string> = {}, photo?: Buffer | null) =>
  t.request('POST', '/api/products', { cookie, form: await productForm(change, photo) });

/** Sends the whole form again, as the site does. `photo` is sent only when given. */
export const editProduct = async (t: TestApp, cookie: string, id: string, change: Record<string, string> = {}, photo: Buffer | null = null) =>
  t.request('PUT', `/api/products/${id}`, { cookie, form: await productForm(change, photo) });
