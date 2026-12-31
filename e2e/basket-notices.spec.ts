import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { db, givenAccount, givenLine, givenProduct, givenSignedIn } from './fixtures.js';
import { sees, shot, text } from './helpers.js';

const line = (page: Page, name: string) => page.locator('.line', { hasText: name });
const quantity = (page: Page, name: string) => line(page, name).getByLabel('Миқдор');
const total = (page: Page) => page.locator('.total');
const P42 = (price: string) => text('P42').replace('{price}', price);
const update = (id: string, set: string) => db.query(`update products set ${set} where id = $1`, [id]);

/** Tea, 3 pieces at 12,50, and sugar, 1 piece at 10,00. */
async function open(page: Page, context: BrowserContext) {
  const shop = await givenSignedIn(context);
  const firm = await givenAccount({ role: 'firm' });
  const tea = await givenProduct(firm.id, { name: 'Чой', piecePrice: 1250 });
  const sugar = await givenProduct(firm.id, { name: 'Шакар', piecePrice: 1000 });
  const teaLine = await givenLine(shop.id, firm.id, tea, { quantity: 3 });
  await givenLine(shop.id, firm.id, sugar, { seenPrice: 1000 });
  await page.goto(`/basket/${firm.id}`);
  await expect(total(page)).toContainText('47,50 сомонӣ');
  const stored = () => db.query('select quantity from basket_lines where id = $1', [teaLine]).then((r) => r.rows[0]?.quantity as number | undefined);
  const type = async (value: string) => { await quantity(page, 'Чой').fill(value); await quantity(page, 'Чой').press('Enter'); };
  return { tea, teaLine, stored, type };
}

test('[003-AC26] a changed price is told with the old one, until the shop changes the quantity', async ({ page, context }) => {
  const { tea, type } = await open(page, context);
  await update(tea.id, 'piece_price = 1500');
  await page.reload();
  await expect(line(page, 'Чой')).toContainText(P42('12,50 сомонӣ'));
  await expect(line(page, 'Чой')).toContainText('45,00 сомонӣ');
  await expect(total(page)).toContainText('55,00 сомонӣ');
  await expect(line(page, 'Шакар')).not.toContainText('Нарх тағйир ёфт');
  await shot(page, '003-AC26');
  await type('4');
  await expect(total(page)).toContainText('70,00 сомонӣ');
  await expect(line(page, 'Чой')).not.toContainText('Нарх тағйир ёфт');
});

test('[003-AC26] a price that changes while the basket is open is told after the next change', async ({ page, context }) => {
  const { tea, type } = await open(page, context);
  await update(tea.id, 'piece_price = 1500');
  await type('2');
  await expect(line(page, 'Чой')).toContainText('30,00 сомонӣ');
  await expect(line(page, 'Чой')).toContainText(P42('12,50 сомонӣ'));
});

test('[003-AC27] other pieces per box are told on the line of a box', async ({ page, context }) => {
  const shop = await givenSignedIn(context);
  const firm = await givenAccount({ role: 'firm' });
  const oil = await givenProduct(firm.id, { name: 'Равған', boxPrice: 12000, piecesPerBox: 8, piecePrice: 1250 });
  await givenLine(shop.id, firm.id, oil, { unit: 'box', seenPrice: 12000, seenPieces: 6 });
  await givenLine(shop.id, firm.id, oil, { unit: 'piece' });
  await page.goto(`/basket/${firm.id}`);
  const told = page.getByText(text('P45').replace('{new}', '8').replace('{old}', '6'));
  await expect(told).toHaveCount(1);
  await expect(page.locator('.line', { hasText: 'Коробка' })).toContainText('пештар 6 буд');
  await shot(page, '003-AC27');
  await page.locator('.line', { hasText: 'Коробка' }).getByRole('button', { name: 'Зиёд кардан' }).click();
  await expect(told).toHaveCount(0);
});

test('[003-AC28] [003-AC29] a product that is gone stays without a sum, and counts again when it is back', async ({ page, context }) => {
  const { tea } = await open(page, context);
  await update(tea.id, 'hidden = true');
  await page.reload();
  await expect(line(page, 'Чой')).toContainText(text('P41'));
  await expect(line(page, 'Чой').locator('img')).toHaveCount(0);
  await expect(quantity(page, 'Чой')).toHaveCount(0);
  await expect(line(page, 'Чой').getByRole('button')).toHaveCount(1);
  await expect(total(page)).toContainText('10,00 сомонӣ');
  await shot(page, '003-AC28');
  await update(tea.id, 'hidden = false, piece_price = 2000');
  await page.reload();
  await expect(quantity(page, 'Чой')).toHaveValue('3');
  await expect(total(page)).toContainText('70,00 сомонӣ');
  await shot(page, '003-AC29');
  await update(tea.id, 'hidden = true');
  await page.reload();
  await line(page, 'Чой').getByRole('button', { name: 'Гирифтан' }).click();
  await expect(line(page, 'Чой')).toHaveCount(0);
});

test('[003-AC39] hidden while the basket is open: P41, nothing kept, the basket as it is now', async ({ page, context }) => {
  const { tea, stored, type } = await open(page, context);
  await update(tea.id, 'hidden = true');
  await type('9');
  await expect(line(page, 'Чой')).toContainText(text('P41'));
  await expect(quantity(page, 'Чой')).toHaveCount(0);
  await expect(total(page)).toContainText('10,00 сомонӣ');
  await shot(page, '003-AC39');
  expect(await stored()).toBe(3);
});

test('[003-AC39] a line removed on another device: P41 and the line is gone', async ({ page, context }) => {
  const { teaLine, stored, type } = await open(page, context);
  await db.query('delete from basket_lines where id = $1', [teaLine]);
  await type('9');
  await sees(page, 'P41');
  await expect(line(page, 'Чой')).toHaveCount(0);
  await expect(total(page)).toContainText('10,00 сомонӣ');
  expect(await stored()).toBeUndefined();
});
