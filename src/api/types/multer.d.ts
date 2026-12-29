// The part of multer this API uses; the package ships no types of its own.
declare module 'multer' {
  import type { RequestHandler } from 'express';
  interface Options {
    storage: unknown;
    limits?: { fileSize?: number; files?: number; fields?: number; fieldSize?: number };
  }
  interface Multer {
    fields(fields: { name: string; maxCount: number }[]): RequestHandler;
  }
  const multer: { (options: Options): Multer; memoryStorage(): unknown };
  export default multer;
}
