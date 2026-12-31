import { expect, test, type Page } from '@playwright/test';
import { db, givenProduct, givenSignedIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

const open = async (page: Page, context: Parameters<typeof givenSignedIn>[0]) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  await page.goto('/catalogue/new');
  return firm;
};
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const photo = (page: Page) => field(page, 'Сурати мол').setInputFiles('e2e/files/shop.jpg');
const save = (page: Page) => button(page, 'Нигоҳ доштан').click();
const fill = async (page: Page, values: Record<string, string>) => {
  for (const [label, value] of Object.entries(values)) await field(page, label).fill(value);
};
const saved = async (firmId: string) => (await db.query('select * from products where firm_id = $1', [firmId])).rows;
const filled = { 'Номи мол': 'Равған 5 л', 'Нархи штук, сомонӣ': '12,50' };

test('[002-AC6] a product with one price is saved and listed', async ({ page, context }) => {
  const firm = await open(page, context);
  await photo(page);
  await fill(page, { ...filled, 'Коди мол (ихтиёрӣ)': '4600' });
  await shot(page, '002-AC6', '-form');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '002-AC6', '-form-computer');
  await save(page);
  await expect(page).toHaveURL('/catalogue');
  await expect(page.locator('.product')).toContainText(['Равған 5 л']);
  expect(await saved(firm.id)).toEqual([expect.objectContaining({ piece_price: 1250, box_price: null, code: '4600' })]);
});

test('[002-AC10] without a photo and a name both get P10 and nothing is saved', async ({ page, context }) => {
  const firm = await open(page, context);
  await fill(page, { 'Нархи штук, сомонӣ': '5' });
  await save(page);
  await expect(page.getByText(text('P10'), { exact: true })).toHaveCount(2);
  await shot(page, '002-AC10');
  expect(await saved(firm.id)).toEqual([]);
});

test('[002-AC11] a file that is not a picture gets P12', async ({ page, context }) => {
  await open(page, context);
  await field(page, 'Сурати мол').setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1') });
  await sees(page, 'P12');
  // A broken picture passes the first look and is refused by the server.
  await field(page, 'Сурати мол').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await fill(page, filled);
  await save(page);
  await sees(page, 'P12');
  await shot(page, '002-AC11');
});

test('[002-AC12] [002-AC13] [002-AC14] [002-AC16] prices, pieces and long texts are marked', async ({ page, context }) => {
  const firm = await open(page, context);
  await photo(page);
  await fill(page, { 'Номи мол': 'а'.repeat(101) });
  await save(page);
  await sees(page, 'P32');
  await expect(page.getByText('Матн хеле дароз аст: то 100 аломат')).toBeVisible();
  await expect(field(page, 'Дар коробка чанд штук?')).toBeHidden();
  await shot(page, '002-AC12');
  await shot(page, '002-AC16');
  await fill(page, { 'Нархи коробка, сомонӣ': '1,234' });
  await save(page);
  await sees(page, 'P33');
  await sees(page, 'P34');
  await shot(page, '002-AC13');
  await shot(page, '002-AC14');
  expect(await saved(firm.id)).toEqual([]);
});

test('[002-AC36] a box price with a dot and its pieces are saved', async ({ page, context }) => {
  const firm = await open(page, context);
  await photo(page);
  await fill(page, { 'Номи мол': 'Орд', 'Нархи коробка, сомонӣ': '1 250.5' });
  await fill(page, { 'Дар коробка чанд штук?': '6' });
  await save(page);
  await expect(page).toHaveURL('/catalogue');
  await expect(page.locator('.product')).toContainText('1 250,50 сомонӣ');
  await shot(page, '002-AC36');
  expect(await saved(firm.id)).toEqual([expect.objectContaining({ box_price: 125050, pieces_per_box: 6 })]);
});

test('[002-AC15] a taken code gets P29 with a way to that product', async ({ page, context }) => {
  const firm = await open(page, context);
  const other = await givenProduct(firm.id, { name: 'Орд', code: '4600' });
  await photo(page);
  await fill(page, { ...filled, 'Коди мол (ихтиёрӣ)': '4600' });
  await save(page);
  await expect(page.getByText('Ин код аллакай дар моли «Орд» ҳаст')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Кушодани он мол' })).toHaveAttribute('href', `/catalogue/${other.id}`);
  await shot(page, '002-AC15');
});

test('[002-AC17] after a failure the text and the photo stay, «Аз нав» saves', async ({ page, context }) => {
  const firm = await open(page, context);
  await photo(page);
  await fill(page, filled);
  await breakApi(page);
  await save(page);
  await sees(page, 'P28');
  await expect(field(page, 'Номи мол')).toHaveValue('Равған 5 л');
  await expect(page.locator('form img.picture')).toBeVisible();
  await shot(page, '002-AC17');
  await repairApi(page);
  await button(page, 'Аз нав').click();
  await expect(page).toHaveURL('/catalogue');
  expect(await saved(firm.id)).toHaveLength(1);
});

test('[002-AC37] a double tap makes one product', async ({ page, context }) => {
  const firm = await open(page, context);
  await photo(page);
  await fill(page, filled);
  await button(page, 'Нигоҳ доштан').dblclick();
  await expect(page).toHaveURL('/catalogue');
  expect(await saved(firm.id)).toHaveLength(1);
});
