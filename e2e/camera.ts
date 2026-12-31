import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { chromium, expect, test as base, type Page } from '@playwright/test';
import { prepareZXingModule, writeBarcode, type WriterOptions } from 'zxing-wasm/writer';

// sharp belongs to the API's workspace.
const sharp = createRequire(import.meta.url)('sharp') as typeof import('sharp').default;

/** A film of one picture for Chrome's pretended camera: the code on a white box, or nothing but the box. */
async function film(code?: Shown) {
  const box = sharp({ create: { width: 1280, height: 720, channels: 3, background: '#e9e4da' } });
  if (code) {
    const wasm = await readFile('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm');
    prepareZXingModule({ overrides: { wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.length) as ArrayBuffer } });
    const { image, error } = await writeBarcode(code.text, { format: code.format, scale: 4 });
    if (!image) throw new Error(error);
    box.composite([{ input: Buffer.from(await image.arrayBuffer()), gravity: 'centre' }]);
  }
  // Chrome finds the film only by its full path.
  const path = resolve(`.local/e2e-files/camera-${process.pid}-${Date.now()}.mjpeg`);
  await mkdir('.local/e2e-files', { recursive: true });
  await writeFile(path, await box.jpeg().toBuffer());
  return path;
}

export interface Shown { format: NonNullable<WriterOptions['format']>; text: string }

/** A test whose browser has a pretended camera looking at `shown`. The computer's own camera is never used. */
export const test = base.extend<{ shown: Shown | undefined }>({
  shown: [undefined, { option: true }],
  context: async ({ shown, contextOptions, baseURL }, use) => {
    const browser = await chromium.launch({
      channel: 'chrome',
      args: ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${await film(shown)}`],
    });
    const context = await browser.newContext({ ...contextOptions, baseURL, locale: 'tg', serviceWorkers: 'block', viewport: { width: 390, height: 844 }, permissions: ['camera'] });
    context.setDefaultTimeout(15_000);
    // Remembers every camera picture the page asked for, to see that it is switched off.
    await context.addInitScript(() => {
      const devices = navigator.mediaDevices;
      const real = devices.getUserMedia.bind(devices);
      const tracks: MediaStreamTrack[] = [];
      Object.assign(window, { cameraTracks: tracks });
      devices.getUserMedia = async (wish) => {
        const stream = await real(wish);
        tracks.push(...stream.getTracks());
        return stream;
      };
    });
    await use(context);
    await browser.close();
  },
  page: async ({ context }, use) => use(await context.newPage()),
});

const cameras = (page: Page) => page.evaluate(() => (window as unknown as { cameraTracks: MediaStreamTrack[] }).cameraTracks.map((track) => track.readyState));
export const cameraIsOn = (page: Page) => expect.poll(() => cameras(page)).toContain('live');
export const cameraIsOff = async (page: Page) => {
  await expect.poll(async () => (await cameras(page)).length).toBeGreaterThan(0);
  await expect.poll(() => cameras(page)).not.toContain('live');
};
