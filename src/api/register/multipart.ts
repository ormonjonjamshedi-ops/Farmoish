import { MAX_DOCUMENTS, MAX_FILE_BYTES } from '@farmoish/contracts';
import type { Request, Response } from 'express';
import multer from 'multer';
import { ApiError } from '../errors.js';
import type { Upload } from '../files/checks.js';

export interface ShopUpload {
  body: Record<string, unknown>;
  documents: Upload[];
  photo?: Upload;
}

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: MAX_DOCUMENTS + 1, fields: 10, fieldSize: 4096 },
}).fields([{ name: 'documents', maxCount: MAX_DOCUMENTS }, { name: 'photo', maxCount: 1 }]);

/** Reads the shop form. Over the limits, the refusal names the field that broke them. */
export function readShopForm(request: Request, response: Response): Promise<ShopUpload> {
  return new Promise((resolve, reject) => {
    parse(request, response, (error?: unknown) => {
      if (error) {
        const { code, field } = error as { code?: string; field?: string };
        if (!code?.startsWith('LIMIT_')) return reject(new ApiError(400, 'P28'));
        return reject(field === 'photo' ? new ApiError(400, 'P12', { field }) : new ApiError(400, 'P11', { field: 'documents' }));
      }
      const { files, body } = request as unknown as { files?: Record<string, Upload[]>; body?: Record<string, unknown> };
      // Names arrive as raw bytes read as latin1.
      const named = (list: Upload[] = []) => list.map((file) => ({ ...file, originalname: Buffer.from(file.originalname, 'latin1').toString('utf8') }));
      resolve({ body: body ?? {}, documents: named(files?.documents), photo: named(files?.photo)[0] });
    });
  });
}
