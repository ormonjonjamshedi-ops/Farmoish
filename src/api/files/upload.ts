import { MAX_FILE_BYTES } from '@farmoish/contracts';
import type { Request, Response } from 'express';
import multer from 'multer';
import { ApiError } from '../errors.js';
import type { Upload } from './checks.js';

export interface PictureUpload { body: Record<string, unknown>; file?: Upload }

/** Reads a form with at most one picture, sent under the name `field`. */
export function readPicture(request: Request, response: Response, field: 'photo' | 'logo'): Promise<PictureUpload> {
  // A text over its own limit must still arrive, to be answered with P38.
  const parse = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 20, fieldSize: 64 * 1024 } }).fields([{ name: field, maxCount: 1 }]);
  return new Promise((resolve, reject) => {
    parse(request, response, (error?: unknown) => {
      if (error) return reject((error as { code?: string }).code === 'LIMIT_FILE_SIZE' ? new ApiError(400, 'P12', { field }) : new ApiError(400, 'P28'));
      const { files, body } = request as unknown as { files?: Record<string, Upload[]>; body?: Record<string, unknown> };
      resolve({ body: body ?? {}, file: files?.[field]?.[0] });
    });
  });
}
