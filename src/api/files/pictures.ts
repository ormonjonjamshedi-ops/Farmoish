import sharp from 'sharp';
import { ApiError } from '../errors.js';
import { checkPhoto, type Upload } from './checks.js';

export interface Pictures { large: Buffer; small: Buffer }

let queue: Promise<unknown> = Promise.resolve();

async function encode(buffer: Buffer): Promise<Pictures> {
  // Turned upright; sharp keeps no metadata unless asked, so the place of the photo is gone (ADR-0006).
  const source = sharp(buffer, { limitInputPixels: 100_000_000 }).rotate();
  const size = async (side: number) => source.clone().resize(side, side, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  return { large: await size(1600), small: await size(400) };
}

/** A product photo or a logo: JPG or PNG up to 10 MB that can really be read. One at a time, they take much memory. */
export async function makePictures(file: Upload, field: 'photo' | 'logo'): Promise<Pictures> {
  const refused = new ApiError(400, 'P12', { field });
  try {
    const { buffer } = checkPhoto(file);
    const made = queue.then(() => encode(buffer));
    queue = made.catch(() => {});
    return await made;
  } catch {
    throw refused;
  }
}
