import { MAX_FILE_BYTES } from '@farmoish/contracts';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { files } from '../db/schema.js';
import { makePictures } from '../files/pictures.js';
import { startApp, type TestApp } from './harness.js';
import { jpeg, pdf, upload } from './samples.js';

const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: '#c33' } });
const refusal = expect.objectContaining({ response: { code: 'P12', field: 'photo' } });

describe('pictures', () => {
  it('[002-AC11] wrong type, broken picture and over 10 MB are refused', async () => {
    for (const bad of [pdf(), Buffer.from('not a picture'), jpeg(), jpeg(MAX_FILE_BYTES + 1), (await picture(50, 50).png().toBuffer()).subarray(0, 40)]) {
      await expect(makePictures(upload(bad), 'photo')).rejects.toEqual(refusal);
    }
  });

  it('[002-AC11] two WebP sizes, upright, without the place or camera of the photo', async () => {
    // Orientation 6: the camera was held upright, the pixels lie on their side.
    const taken = await picture(3000, 2000).jpeg().withExif({ IFD0: { Make: 'Phone' } }).withMetadata({ orientation: 6 }).toBuffer();
    const { large, small } = await makePictures(upload(taken), 'photo');
    const [a, b] = [await sharp(large).metadata(), await sharp(small).metadata()];
    expect([a.format, a.width, a.height, b.format, b.width, b.height]).toEqual(['webp', 1067, 1600, 'webp', 267, 400]);
    expect([a.exif, b.exif, a.orientation]).toEqual([undefined, undefined, undefined]);
    const tiny = await makePictures(upload(await picture(100, 80).png().toBuffer()), 'photo');
    expect(await sharp(tiny.large).metadata()).toMatchObject({ width: 100, height: 80 });
  });
});

describe('the file route', () => {
  let t: TestApp;
  beforeAll(async () => { t = await startApp(); });
  afterAll(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  it('[002-AC33] the small copy is served to the owner and the admin only', async () => {
    const [firm, other, shop, admin] = [await t.signIn({ role: 'firm' }), await t.signIn({ role: 'firm' }), await t.signIn({ role: 'shop' }), await t.signIn({ role: 'admin' })];
    const [storedName, smallName] = [await t.files.put(Buffer.from('large')), await t.files.put(Buffer.from('small'))];
    const [file] = await t.db.insert(files)
      .values({ accountId: firm.account.id, kind: 'product', mime: 'image/webp', bytes: 5, storedName, smallName, originalName: 'photo.webp' }).returning();
    const get = (cookie?: string, query = '') => t.request('GET', `/api/files/${file!.id}${query}`, { cookie });
    expect((await get(firm.cookie)).body).toBe('large');
    expect((await get(firm.cookie, '?size=small')).body).toBe('small');
    expect((await get(admin.cookie, '?size=small')).body).toBe('small');
    for (const cookie of [other.cookie, shop.cookie]) expect(await get(cookie, '?size=small')).toMatchObject({ status: 403, body: { code: 'P26' } });
    expect((await get(undefined, '?size=small')).status).toBe(401);
  });
});
