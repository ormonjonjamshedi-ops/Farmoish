import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { db, lastCode, newPhone } from './fixtures.js';
import { button, fakeTiles, marker, openForm, sees, shot, text } from './helpers.js';

const PHOTO = 'e2e/files/shop.jpg';
const documents = (page: Page) => page.getByLabel('Патент ё ҳуҷҷати андоз');
const photo = (page: Page) => page.getByLabel('Сурати мағоза');
const pdf = (name: string, size = 100) => ({ name, mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.7'), Buffer.alloc(size)]) });
const send = (page: Page) => button(page, 'Фиристодани дархост').click();
const saved = async (phone: string) => {
  const { rows } = await db.query(`select a.*, (select json_agg(f order by f.original_name) from files f where f.account_id = a.id) files from accounts a where phone = $1`, [`+992${phone}`]);
  return rows;
};
async function fillTexts(page: Page) {
  await page.getByLabel('Номи мағоза').fill('Мағозаи «Баракат»');
  await page.getByLabel('Суроға').fill('Душанбе, кӯчаи Рӯдакӣ 84');
}

test('[001-AC17] shop request is pending with all its data', async ({ page }) => {
  await fakeTiles(page);
  const phone = newPhone();
  await openForm(page, 'Мағоза', phone, lastCode);
  await fillTexts(page);
  await documents(page).setInputFiles(PHOTO);
  await documents(page).setInputFiles(pdf('андоз.pdf'));
  await photo(page).setInputFiles(PHOTO);
  await page.locator('.map-box').click();
  await expect(marker(page)).toBeVisible();
  await shot(page, '001-AC17', '-form');
  await send(page);
  await sees(page, 'P09');
  await shot(page, '001-AC17');
  const [row] = await saved(phone);
  expect(row).toMatchObject({ role: 'shop', status: 'pending', name: 'Мағозаи «Баракат»', address: 'Душанбе, кӯчаи Рӯдакӣ 84' });
  expect(row.lat).toBeCloseTo(38.56, 1);
  expect(row.files.map((f: { kind: string; original_name: string }) => [f.kind, f.original_name])).toEqual(
    expect.arrayContaining([['document', 'shop.jpg'], ['document', 'андоз.pdf'], ['photo', 'shop.jpg']]));
});

test('[001-AC19] every empty field gets P10 and nothing is created', async ({ page }) => {
  await fakeTiles(page);
  const phone = newPhone();
  await openForm(page, 'Мағоза', phone, lastCode);
  await send(page);
  await expect(page.getByText(text('P10'))).toHaveCount(5);
  expect(await saved(phone)).toEqual([]);
  await shot(page, '001-AC19', '-shop');
});

test('[001-AC20] wrong type, over 10 MB and a fourth file get P11', async ({ page }) => {
  await fakeTiles(page);
  await openForm(page, 'Мағоза', newPhone(), lastCode);
  const files = page.getByRole('main').getByRole('listitem');
  const refusal = page.getByRole('alert').filter({ hasText: text('P11') });
  await documents(page).setInputFiles({ name: 'a.docx', mimeType: 'application/msword', buffer: Buffer.from('x') });
  await expect(refusal).toBeVisible();
  await expect(files).toHaveCount(0);
  await documents(page).setInputFiles(pdf('a.pdf'));
  await expect(refusal).toBeHidden();
  await documents(page).setInputFiles(pdf('big.pdf', 10 * 1024 * 1024));
  await expect(refusal).toBeVisible();
  await documents(page).setInputFiles([pdf('b.pdf'), pdf('c.pdf'), pdf('d.pdf')]);
  await expect(refusal).toBeVisible();
  await expect(files).toHaveText(['a.pdf', 'b.pdf', 'c.pdf']);
  await shot(page, '001-AC20');
  await page.getByRole('button', { name: 'Гирифтан: a.pdf' }).click();
  await expect(files).toHaveText(['b.pdf', 'c.pdf']);
  await expect(refusal).toBeHidden();
});

test('[001-AC20] a file that only pretends to be a PDF is refused by the server and the form is kept', async ({ page }) => {
  await fakeTiles(page);
  const phone = newPhone();
  await openForm(page, 'Мағоза', phone, lastCode);
  await fillTexts(page);
  await documents(page).setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') });
  await photo(page).setInputFiles(PHOTO);
  await page.locator('.map-box').click();
  await send(page);
  await expect(page.getByRole('alert').filter({ hasText: text('P11') })).toBeVisible();
  await expect(page.getByLabel('Номи мағоза')).toHaveValue('Мағозаи «Баракат»');
  expect(await saved(phone)).toEqual([]);
});

test('[001-AC21] wrong photo type or size gets P12', async ({ page }) => {
  await fakeTiles(page);
  await openForm(page, 'Мағоза', newPhone(), lastCode);
  await photo(page).setInputFiles(pdf('a.pdf'));
  await sees(page, 'P12');
  await shot(page, '001-AC21');
  await photo(page).setInputFiles(PHOTO);
  await expect(page.getByText(text('P12'))).toBeHidden();
  await expect(page.locator('img.picture')).toBeVisible();
  await photo(page).setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await sees(page, 'P12');
});

/** The picture of the map that holds a place, as z/x/y. */
const tileOf = (lat: number, lng: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return `${z}/${Math.floor(((lng + 180) / 360) * 2 ** z)}/${Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * 2 ** z)}`;
};

test('[001-AC22] location refused shows Dushanbe', async ({ page }) => {
  const tiles = await fakeTiles(page);
  await openForm(page, 'Мағоза', newPhone(), lastCode);
  await expect.poll(() => tiles.some((url) => url.includes(tileOf(38.5598, 68.787, 12)))).toBe(true);
  await expect(marker(page)).toHaveCount(0);
  await page.locator('.map-box').click();
  await expect(marker(page)).toBeVisible();
  await shot(page, '001-AC22');
});

test.describe('location allowed', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 40.2833, longitude: 69.6333 } });

  test('[001-AC61] a point is placed there and can be moved', async ({ page }) => {
    const tiles = await fakeTiles(page);
    const phone = newPhone();
    await openForm(page, 'Мағоза', phone, lastCode);
    await expect(marker(page)).toBeVisible();
    await expect.poll(() => tiles.some((url) => url.includes(tileOf(40.2833, 69.6333, 16)))).toBe(true);
    await fillTexts(page);
    await documents(page).setInputFiles(pdf('a.pdf'));
    await photo(page).setInputFiles(PHOTO);
    await marker(page).scrollIntoViewIfNeeded();
    const box = (await marker(page).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y, { steps: 4 });
    await page.mouse.move(x + 60, y, { steps: 4 });
    await page.mouse.up();
    await shot(page, '001-AC61');
    await send(page);
    await sees(page, 'P09');
    const [row] = await saved(phone);
    expect(row.lat).toBeCloseTo(40.2833, 3);
    expect(row.lng).toBeGreaterThan(69.6338);
    expect(row.lng).toBeLessThan(69.64);
  });
});

test('[001-AC66] a map that does not load shows P28 and loads after «Аз нав»', async ({ page }) => {
  await page.route('**/test-tiles/**', (route) => route.fulfill({ status: 500 }));
  await openForm(page, 'Мағоза', newPhone(), lastCode);
  await page.getByLabel('Номи мағоза').fill('Баракат');
  await sees(page, 'P28');
  await shot(page, '001-AC66', '-map');
  await page.unroute('**/test-tiles/**');
  await fakeTiles(page);
  await button(page, 'Аз нав').click();
  await expect(page.getByText(text('P28'))).toBeHidden();
  await expect(page.getByLabel('Номи мағоза')).toHaveValue('Баракат');
});

test('[001-AC23] a fault keeps the texts, the files, the photo and the point', async ({ page }) => {
  await fakeTiles(page);
  await openForm(page, 'Мағоза', newPhone(), lastCode);
  await fillTexts(page);
  await documents(page).setInputFiles(pdf('a.pdf'));
  await photo(page).setInputFiles(PHOTO);
  await page.locator('.map-box').click();
  await page.route('**/api/register/shop', (route) => route.abort());
  await send(page);
  await sees(page, 'P13');
  await shot(page, '001-AC23', '-shop');
  await page.unroute('**/api/register/shop');
  await send(page);
  await sees(page, 'P09');
});

test('[001-AC17] a form of 40 MB goes through the site', async ({ page }, info) => {
  await fakeTiles(page);
  const phone = newPhone();
  await openForm(page, 'Мағоза', phone, lastCode);
  await fillTexts(page);
  const full = async (name: string, head: number[]) => {
    const content = Buffer.alloc(10 * 1024 * 1024);
    content.set(head);
    const path = info.outputPath(name);
    await writeFile(path, content);
    return path;
  };
  const jpeg = [0xff, 0xd8, 0xff, 0xe0];
  const paths = await Promise.all([1, 2, 3].map((n) => full(`${n}.jpg`, jpeg)));
  await documents(page).setInputFiles(paths);
  await photo(page).setInputFiles(await full('photo.jpg', jpeg));
  await page.locator('.map-box').click();
  await send(page);
  await expect(page.getByText(text('P09'))).toBeVisible({ timeout: 20_000 });
  const [row] = await saved(phone);
  expect(row.files.map((f: { bytes: number }) => f.bytes)).toEqual(Array(4).fill(10 * 1024 * 1024));
});
