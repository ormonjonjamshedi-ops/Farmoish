import { MAX_FILE_BYTES } from '@farmoish/contracts';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkDocuments, checkPhoto } from '../files/checks.js';
import { diskStore } from '../files/store.js';
import { jpeg, pdf, png, upload } from './samples.js';

const refusal = (code: string, field: string) => expect.objectContaining({ response: { code, field } });

describe('documents', () => {
  it('[001-AC20] JPG, PNG and PDF up to 10 MB, at most three', () => {
    expect(checkDocuments([upload(jpeg()), upload(png()), upload(pdf())]).map((f) => f.mime))
      .toEqual(['image/jpeg', 'image/png', 'application/pdf']);
  });

  it('[001-AC20] wrong type, over 10 MB, fourth file', () => {
    const bad = (files: Parameters<typeof checkDocuments>[0]) => expect(() => checkDocuments(files)).toThrow(refusal('P11', 'documents'));
    bad([upload(Buffer.from('MZ program'), 'patent.pdf')]);
    bad([upload(pdf(MAX_FILE_BYTES + 1))]);
    bad([upload(pdf()), upload(pdf()), upload(pdf()), upload(pdf())]);
    expect(() => checkDocuments([upload(pdf(MAX_FILE_BYTES))])).not.toThrow();
  });
});

describe('shop photo', () => {
  it('[001-AC21] wrong photo type or size', () => {
    const bad = (buffer: Buffer) => expect(() => checkPhoto(upload(buffer))).toThrow(refusal('P12', 'photo'));
    bad(pdf());
    bad(Buffer.from('not a picture'));
    bad(jpeg(MAX_FILE_BYTES + 1));
    expect(checkPhoto(upload(png())).mime).toBe('image/png');
  });
});

describe('file store', () => {
  let dir: string;
  beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'farmoish-')); });
  afterAll(async () => { await rm(dir, { recursive: true, force: true }); });

  it('[001-AC20] files are kept under random names and can be removed', async () => {
    const store = diskStore(dir);
    const name = await store.put(pdf());
    expect(name).toMatch(/^[0-9a-f-]{36}$/);
    expect((await store.read(name)).subarray(0, 5).toString()).toBe('%PDF-');
    await expect(store.read('../secret')).rejects.toThrow();
    await store.remove(name);
    expect(await readdir(dir)).toEqual([]);
  });
});
