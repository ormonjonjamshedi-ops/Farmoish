import { prepareZXingModule, readBarcodes, type ReaderOptions } from 'zxing-wasm/reader';

// From our own site, never from the library's default address (ADR-0007).
const wasm = new URL('zxing-wasm/reader/zxing_reader.wasm', import.meta.url).href;
prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm : prefix + path) } });

const OPTIONS: ReaderOptions = { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'ITF', 'Code128', 'Code39', 'QRCode'], maxNumberOfSymbols: 1 };

/** Loads the reader before the first picture. */
export const loadReader = () => prepareZXingModule({ fireImmediately: true });

/** The code in the picture as it is printed, or nothing. The picture stays on the device. */
export async function readCode(picture: ImageData): Promise<string | undefined> {
  const found = (await readBarcodes(picture, OPTIONS)).find((result) => result.isValid && result.text.trim() !== '');
  if (!found) return undefined;
  // The reader writes the 12 digits of UPC-A as 13 with a zero in front; under the lines there are 12.
  return found.symbology === 'EANUPC' && /^0\d{12}$/.test(found.text) ? found.text.slice(1) : found.text;
}
