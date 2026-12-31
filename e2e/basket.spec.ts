import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { db, givenAccount, givenLine, givenProduct, givenSignedIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot } from './helpers.js';

/** A basket of one firm: 2 boxes of oil (99,00 with the discount) and 3 pieces of tea (12,50). */
async function open(page: Page, context: BrowserContext) {
  const shop = await givenSignedIn(context);
  const firm = await givenAccount({ role: 'firm', name: 'Орди Ҳисор' });
  const oil = await givenProduct(firm.id, { name: 'Равған', boxPrice: 12000, piecesPerBox: 6, piecePrice: null, discountPrice: 9900, discountUntil: '2099-03-05' });
  const tea = await givenProduct(firm.id, { name: 'Чой', piecePrice: 1250 });
  await givenLine(shop.id, firm.id, oil, { unit: 'box', quantity: 2, seenPrice: 9900, seenPieces: 6 });
  await givenLine(shop.id, firm.id, tea, { quantity: 3 });
  await page.goto(`/basket/${firm.id}`);
  return { shop, firm, oil, tea };
}
const line = (page: Page, name: string) => page.locator('.line', { hasText: name });
const quantity = (page: Page, name: string) => line(page, name).getByLabel('Миқдор');
const total = (page: Page) => page.locator('.total');
const stored = (shopId: string) => db.query('select name, quantity from basket_lines where shop_id = $1 order by name', [shopId]).then((r) => r.rows.map((l) => `${l.name} ${l.quantity}`));

test('[003-AC23] every line with photo, name, unit, quantity, price and sum, and the total', async ({ page, context }) => {
  await open(page, context);
  await expect(page.getByRole('heading', { name: 'Орди Ҳисор' })).toBeVisible();
  await expect(page.locator('.line')).toHaveCount(2);
  await expect(line(page, 'Равған').locator('img.thumb')).toBeVisible();
  await expect(line(page, 'Равған')).toContainText('Коробка: 99,00 сомонӣ');
  await expect(line(page, 'Равған')).toContainText('198,00 сомонӣ');
  await expect(quantity(page, 'Равған')).toHaveValue('2');
  await expect(line(page, 'Чой')).toContainText('Штук: 12,50 сомонӣ');
  await expect(line(page, 'Чой')).toContainText('37,50 сомонӣ');
  await expect(total(page)).toContainText('235,50 сомонӣ');
  await shot(page, '003-AC23');
});

test('[003-AC24] a new quantity is saved and counted at once', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await quantity(page, 'Чой').fill('10');
  await quantity(page, 'Чой').press('Enter');
  await expect(line(page, 'Чой')).toContainText('125,00 сомонӣ');
  await expect(total(page)).toContainText('323,00 сомонӣ');
  await line(page, 'Чой').getByRole('button', { name: 'Зиёд кардан' }).click();
  await line(page, 'Чой').getByRole('button', { name: 'Зиёд кардан' }).click();
  await expect(total(page)).toContainText('348,00 сомонӣ');
  await expect.poll(() => stored(shop.id)).toEqual(['Равған 2', 'Чой 12']);
  await quantity(page, 'Равған').fill('5');
  await total(page).click();
  await expect(line(page, 'Равған')).toContainText('495,00 сомонӣ');
  await shot(page, '003-AC24');
  await page.reload();
  await expect(quantity(page, 'Равған')).toHaveValue('5');
  await quantity(page, 'Равған').fill('0');
  await quantity(page, 'Равған').press('Enter');
  await sees(page, 'P44');
  await expect(quantity(page, 'Равған')).toHaveValue('0');
  expect(await stored(shop.id)).toEqual(['Равған 5', 'Чой 12']);
});

test('[003-AC25] a removed line leaves the sum, the last one empties the basket', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await line(page, 'Равған').getByRole('button', { name: 'Гирифтан' }).click();
  await expect(page.locator('.line')).toHaveCount(1);
  await expect(total(page)).toContainText('37,50 сомонӣ');
  expect(await stored(shop.id)).toEqual(['Чой 3']);
  await shot(page, '003-AC25');
  await line(page, 'Чой').getByRole('button', { name: 'Гирифтан' }).click();
  await sees(page, 'P14');
  await page.getByRole('link', { name: 'Корзина' }).click();
  await expect(page).toHaveURL('/basket');
  await sees(page, 'P14');
});

test('[003-AC38] a basket without lines shows P14 while another firm has some', async ({ page, context }) => {
  const shop = await givenSignedIn(context);
  const other = await givenAccount({ role: 'firm' });
  await givenLine(shop.id, other.id, await givenProduct(other.id));
  const empty = await givenAccount({ role: 'firm', name: 'Фирмаи бе сатр' });
  await page.goto(`/basket/${empty.id}`);
  await expect(page.getByRole('heading', { name: 'Фирмаи бе сатр' })).toBeVisible();
  await sees(page, 'P14');
  await expect(page.locator('.line')).toHaveCount(0);
  await shot(page, '003-AC38');
});

test('[003-AC31] after a fault or without internet the basket and the typed number stay', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await breakApi(page);
  await quantity(page, 'Чой').fill('7');
  await quantity(page, 'Чой').press('Enter');
  await sees(page, 'P28');
  await expect(quantity(page, 'Чой')).toHaveValue('7');
  await expect(total(page)).toContainText('235,50 сомонӣ');
  await line(page, 'Равған').getByRole('button', { name: 'Гирифтан' }).click();
  await expect(line(page, 'Равған')).toContainText('Хато шуд');
  await expect(page.locator('.line')).toHaveCount(2);
  await shot(page, '003-AC31', '-basket');
  await repairApi(page);
  await line(page, 'Чой').getByRole('button', { name: 'Аз нав' }).click();
  await expect(line(page, 'Чой')).toContainText('87,50 сомонӣ');
  await context.setOffline(true);
  await quantity(page, 'Чой').fill('9');
  await quantity(page, 'Чой').press('Enter');
  await sees(page, 'P27');
  await expect(quantity(page, 'Чой')).toHaveValue('9');
  await button(page, 'Гирифтан').first().click();
  await expect(page.locator('.line')).toHaveCount(2);
  await context.setOffline(false);
  expect(await stored(shop.id)).toEqual(['Равған 2', 'Чой 7']);
});

test('[003-AC24] [003-AC25] the browser’s way back shows the basket as it is now', async ({ page, context }) => {
  const { shop, firm } = await open(page, context);
  await quantity(page, 'Чой').fill('10');
  await quantity(page, 'Чой').press('Enter');
  await expect(total(page)).toContainText('323,00 сомонӣ');
  await page.getByRole('link', { name: 'Корзина' }).click();
  await expect(page.locator('.product', { hasText: 'Орди Ҳисор' })).toContainText('323,00 сомонӣ');
  await page.goBack();
  await expect(page).toHaveURL(`/basket/${firm.id}`);
  await expect(quantity(page, 'Чой')).toHaveValue('10');
  await expect(total(page)).toContainText('323,00 сомонӣ');
  await page.goForward();
  await expect(page).toHaveURL('/basket');
  await page.getByRole('link', { name: 'Орди Ҳисор' }).click();
  for (const name of ['Равған', 'Чой']) {
    await line(page, name).getByRole('button', { name: 'Гирифтан' }).click();
    await expect(line(page, name)).toHaveCount(0);
  }
  expect(await stored(shop.id)).toEqual([]);
  await page.goBack();
  await expect(page).toHaveURL('/basket');
  await sees(page, 'P14');
  await expect(page.locator('.product')).toHaveCount(0);
});

test('[003-AC25] one tap removes a line whose quantity was just typed', async ({ page, context }) => {
  const { shop } = await open(page, context);
  for (const [name, typed] of [['Чой', '8'], ['Равған', '0']] as const) {
    await quantity(page, name).fill(typed);
    await line(page, name).getByRole('button', { name: 'Гирифтан' }).click();
    await expect(line(page, name)).toHaveCount(0);
  }
  await expect(page.getByText('Дигар нест')).toHaveCount(0);
  expect(await stored(shop.id)).toEqual([]);
});

test('[003-AC24] [003-AC25] removing one line still saves the number typed in another', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await quantity(page, 'Чой').fill('8');
  await line(page, 'Равған').getByRole('button', { name: 'Гирифтан' }).click();
  await expect(line(page, 'Равған')).toHaveCount(0);
  await expect(total(page)).toContainText('100,00 сомонӣ');
  await expect.poll(() => stored(shop.id)).toEqual(['Чой 8']);
});

test('[003-AC25] [003-AC31] «Аз нав» after a failed removal removes the line, also with a typed number', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await quantity(page, 'Чой').fill('8');
  await breakApi(page);
  await line(page, 'Чой').getByRole('button', { name: 'Гирифтан' }).click();
  await expect(line(page, 'Чой')).toContainText('Хато шуд');
  await expect(quantity(page, 'Чой')).toHaveValue('8');
  await repairApi(page);
  await line(page, 'Чой').getByRole('button', { name: 'Аз нав' }).click();
  await expect(line(page, 'Чой')).toHaveCount(0);
  expect(await stored(shop.id)).toEqual(['Равған 2']);
});

test('[003-AC31] a connection lost right after a saved change takes neither the basket nor the next number', async ({ page, context }) => {
  const { firm } = await open(page, context);
  // Whatever the page would ask for again by itself does not arrive.
  await page.route((url) => url.pathname === `/basket/${firm.id}`, (route) => route.abort());
  await quantity(page, 'Чой').fill('4');
  await quantity(page, 'Чой').press('Enter');
  await expect(line(page, 'Чой')).toContainText('50,00 сомонӣ');
  await quantity(page, 'Чой').fill('9');
  await page.waitForTimeout(1000);
  await expect(quantity(page, 'Чой')).toHaveValue('9');
  await expect(page.locator('.line')).toHaveCount(2);
});
