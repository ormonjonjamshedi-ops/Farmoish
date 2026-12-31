import { expect, test, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenProduct, givenSignedIn } from './fixtures.js';
import { button, sees, shot } from './helpers.js';

const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const PRICE = 'Нархи тахфифи коробка, сомонӣ';
const DAY = 'Рӯзи охири тахфиф';
const day = (shift: number) => dushanbeDay(new Date(Date.now() + shift * 24 * 3600_000));
const save = (page: Page) => button(page, 'Нигоҳ доштан').click();
const row = async (id: string) => (await db.query('select box_price, discount_price, discount_until::text as until, name from products where id = $1', [id])).rows[0];
const start = async (page: Page, context: Parameters<typeof givenSignedIn>[0], change: Parameters<typeof givenProduct>[1] = {}) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  const product = await givenProduct(firm.id, { name: 'Орд', boxPrice: 30000, piecesPerBox: 2, piecePrice: 16000, ...change });
  await page.goto(`/catalogue/${product.id}`);
  return product;
};

test('[002-AC18] the old box price is crossed out next to the new one and its last day', async ({ page, context }) => {
  const product = await start(page, context);
  await field(page, PRICE).fill('270');
  await field(page, DAY).fill('2099-03-05');
  await shot(page, '002-AC18', '-form');
  await save(page);
  await expect(page).toHaveURL('/catalogue');
  const card = page.locator('.product');
  await expect(card.locator('s')).toHaveText('300,00 сомонӣ');
  await expect(card).toContainText('270,00 сомонӣ');
  await expect(card).toContainText('Тахфиф то 5 март 2099');
  // The price of one piece has no discount.
  await expect(card).toContainText('Штук: 160,00 сомонӣ');
  await shot(page, '002-AC18');
  expect(await row(product.id)).toMatchObject({ discount_price: 27000, until: '2099-03-05' });
});

test('[002-AC18] [002-AC19] on its last day the discount is shown, the day after it is not', async ({ page, context }) => {
  const product = await start(page, context, { discountPrice: 27000, discountUntil: day(0) });
  await page.goto('/catalogue');
  await expect(page.locator('.product s')).toHaveText('300,00 сомонӣ');
  await db.query('update products set discount_until = $2 where id = $1', [product.id, day(-1)]);
  await page.reload();
  await expect(page.locator('.product')).toContainText('Коробка: 300,00 сомонӣ');
  await expect(page.locator('.product s')).toHaveCount(0);
  await expect(page.locator('.product')).not.toContainText('Тахфиф');
  await shot(page, '002-AC19');
});

test('[002-AC20] a discount removed early is gone at once', async ({ page, context }) => {
  const product = await start(page, context, { discountPrice: 27000, discountUntil: day(5) });
  await expect(field(page, PRICE)).toHaveValue('270,00');
  await expect(field(page, DAY)).toHaveValue(day(5));
  await button(page, 'Гирифтани тахфиф').click();
  await expect(field(page, PRICE)).toHaveValue('');
  await expect(field(page, DAY)).toHaveValue('');
  await save(page);
  await expect(page).toHaveURL('/catalogue');
  await expect(page.locator('.product')).toContainText('Коробка: 300,00 сомонӣ');
  await expect(page.locator('.product s')).toHaveCount(0);
  await shot(page, '002-AC20');
  expect(await row(product.id)).toMatchObject({ discount_price: null, until: null });
});

test('[002-AC21] not lower than the box price, also when only the box price changes', async ({ page, context }) => {
  const product = await start(page, context, { discountPrice: 27000, discountUntil: day(5) });
  await field(page, 'Нархи коробка, сомонӣ').fill('270');
  await save(page);
  await sees(page, 'P35');
  await shot(page, '002-AC21');
  expect((await row(product.id)).box_price).toBe(30000);
});

test('[002-AC22] [002-AC38] [002-AC23] a missing or past day, a missing price, a missing box price', async ({ page, context }) => {
  const product = await start(page, context);
  await field(page, PRICE).fill('270');
  await save(page);
  await sees(page, 'P36');
  await field(page, DAY).fill(day(-1));
  await save(page);
  await sees(page, 'P36');
  await shot(page, '002-AC22');
  await field(page, PRICE).fill('');
  await field(page, DAY).fill(day(1));
  await save(page);
  await sees(page, 'P10');
  await shot(page, '002-AC38');
  await field(page, PRICE).fill('270');
  await field(page, 'Нархи коробка, сомонӣ').fill('');
  await save(page);
  await sees(page, 'P39');
  await shot(page, '002-AC23');
  expect(await row(product.id)).toMatchObject({ box_price: 30000, discount_price: null });
});

test('[002-AC39] a product with an ended discount is changed as one without', async ({ page, context }) => {
  const product = await start(page, context, { discountPrice: 27000, discountUntil: day(-1) });
  await expect(field(page, PRICE)).toHaveValue('');
  await expect(field(page, DAY)).toHaveValue('');
  await field(page, 'Нархи коробка, сомонӣ').fill('200');
  await save(page);
  await expect(page).toHaveURL('/catalogue');
  await expect(page.locator('.product')).toContainText('Коробка: 200,00 сомонӣ');
  await shot(page, '002-AC39');
  expect(await row(product.id)).toMatchObject({ box_price: 20000, discount_price: null, until: null });
});

test('[002-AC39] a form opened before midnight: only the server judges a discount nobody touched', async ({ page, context }) => {
  const product = await start(page, context, { discountPrice: 27000, discountUntil: day(0) });
  // The server answers as it does after midnight, when the discount has ended (api test [002-AC39]).
  let sent = 0;
  await page.route(`**/api/products/${product.id}`, (route) => { sent += 1; return route.fulfill({ status: 200, json: { id: product.id } }); });
  await field(page, 'Нархи коробка, сомонӣ').fill('200');
  await save(page);
  await expect(page).toHaveURL('/catalogue');
  expect(sent).toBe(1);
});
