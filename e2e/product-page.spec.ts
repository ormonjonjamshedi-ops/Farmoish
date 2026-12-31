import { expect, test, type Page } from '@playwright/test';
import { db, givenProduct, givenSignedIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const row = async (id: string) => (await db.query('select * from products where id = $1', [id])).rows[0];
const start = async (page: Page, context: Parameters<typeof givenSignedIn>[0], change: Parameters<typeof givenProduct>[1] = {}) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  const product = await givenProduct(firm.id, { name: 'Орд 50 кг', description: 'Навъи олӣ', code: '4600', boxPrice: 125050, piecesPerBox: 2, piecePrice: null, ...change });
  await page.goto('/catalogue');
  await page.getByRole('link', { name: 'Орд 50 кг' }).click();
  await expect(field(page, 'Номи мол')).toHaveValue('Орд 50 кг');
  return { firm, product };
};

test('[002-AC9] the firm opens its product, changes it and sees the new data', async ({ page, context }) => {
  const { product } = await start(page, context);
  await expect(field(page, 'Нархи коробка, сомонӣ')).toHaveValue('1 250,50');
  await expect(field(page, 'Дар коробка чанд штук?')).toHaveValue('2');
  await expect(field(page, 'Коди мол (ихтиёрӣ)')).toHaveValue('4600');
  await expect(field(page, 'Тавсиф (ихтиёрӣ)')).toHaveValue('Навъи олӣ');
  await expect(page.locator('form img.picture')).toBeVisible();
  await shot(page, '002-AC9');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '002-AC9', '-computer');
  await field(page, 'Номи мол').fill('Орди нав');
  await field(page, 'Нархи коробка, сомонӣ').fill('1300');
  await button(page, 'Нигоҳ доштан').click();
  await expect(page).toHaveURL('/catalogue');
  await expect(page.locator('.product')).toContainText(['Орди нав']);
  await expect(page.locator('.product')).toContainText(['1 300,00 сомонӣ']);
  // Nothing else has changed, the photo neither.
  expect(await row(product.id)).toMatchObject({ box_price: 130000, pieces_per_box: 2, code: '4600', description: 'Навъи олӣ', photo_id: product.photoId });
});

test('[002-AC17] a failed change keeps what was typed', async ({ page, context }) => {
  const { product } = await start(page, context);
  await field(page, 'Номи мол').fill('Орди нав');
  await breakApi(page);
  await button(page, 'Нигоҳ доштан').click();
  await sees(page, 'P28');
  await expect(field(page, 'Номи мол')).toHaveValue('Орди нав');
  await repairApi(page);
  await button(page, 'Аз нав').click();
  await expect(page).toHaveURL('/catalogue');
  expect((await row(product.id)).name).toBe('Орди нав');
});

test('[002-AC24] [002-AC25] hide and show again, what is typed stays', async ({ page, context }) => {
  const { product } = await start(page, context);
  await field(page, 'Номи мол').fill('Навишташуда');
  await button(page, 'Пинҳон кардан').click();
  await expect(button(page, 'Боз нишон додан')).toBeVisible();
  await expect(page.locator('.tag.off-list')).toHaveText('Пинҳон');
  await expect(field(page, 'Номи мол')).toHaveValue('Навишташуда');
  await shot(page, '002-AC24');
  expect(await row(product.id)).toMatchObject({ hidden: true, name: 'Орд 50 кг', box_price: 125050 });
  await button(page, 'Боз нишон додан').click();
  await expect(button(page, 'Пинҳон кардан')).toBeVisible();
  await expect(page.locator('.tag.off-list')).toBeHidden();
  await shot(page, '002-AC25');
  expect((await row(product.id)).hidden).toBe(false);
});

test('[002-AC26] [002-AC27] deleting asks P37 first and is for good', async ({ page, context }) => {
  const { product } = await start(page, context);
  await button(page, 'Нест кардан').click();
  await sees(page, 'P37');
  await shot(page, '002-AC26');
  expect(await row(product.id)).toBeDefined();
  await button(page, 'Бекор кардан').click();
  await expect(page.getByText(text('P37'))).toBeHidden();
  expect(await row(product.id)).toBeDefined();
  await button(page, 'Нест кардан').click();
  await button(page, 'Ҳа, нест кардан').click();
  await expect(page).toHaveURL('/catalogue');
  await sees(page, 'P14');
  await shot(page, '002-AC27');
  expect(await row(product.id)).toBeUndefined();
});

test('[002-AC35] a product deleted on another device gives P26', async ({ page, context }) => {
  const { product } = await start(page, context);
  await db.query('delete from products where id = $1', [product.id]);
  await button(page, 'Нигоҳ доштан').click();
  await expect(page).toHaveURL('/no-access');
  await sees(page, 'P26');
  await shot(page, '002-AC35');
  await page.goto(`/catalogue/${product.id}`);
  await expect(page).toHaveURL('/no-access');
});
