import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { db, givenAccount, givenProduct, givenSignedIn, type GivenProduct } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

const boxed = { name: 'Равғани офтобпараст', description: 'Шишаи 1 литр', code: '4600', boxPrice: 12000, piecesPerBox: 6, piecePrice: 2500 };
async function open(page: Page, context: BrowserContext, change: Partial<GivenProduct> = boxed) {
  const firm = await givenAccount({ role: 'firm' });
  const product = await givenProduct(firm.id, change);
  const shop = await givenSignedIn(context);
  await page.goto(`/firms/${firm.id}/${product.id}`);
  return { firm, product, shop };
}
const quantity = (page: Page) => page.getByLabel('Миқдор', { exact: true });
const add = (page: Page) => button(page, 'Ба корзина').click();
const unit = (page: Page, name: 'Коробка' | 'Штук') => page.getByRole('radio', { name }).check();
const lines = (shopId: string) => db.query('select unit, quantity from basket_lines where shop_id = $1 order by unit', [shopId]).then((r) => r.rows);
const added = (page: Page) => sees(page, 'P43');

test('[003-AC9] [003-AC36] all of the product, and no unit chosen beforehand', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await expect(page.getByRole('heading', { name: boxed.name })).toBeVisible();
  await expect.poll(() => page.locator('img.picture').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  for (const part of ['Шишаи 1 литр', '4600', '120,00 сомонӣ', '25,00 сомонӣ', '6 штук']) await expect(page.getByRole('main')).toContainText(part);
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(quantity(page)).toHaveValue('1');
  await shot(page, '003-AC9');
  await add(page);
  await sees(page, 'P46');
  await shot(page, '003-AC36');
  expect(await lines(shop.id)).toEqual([]);
});

test('[003-AC15] [003-AC17] each unit is a line, the same unit adds up', async ({ page, context }) => {
  const { shop } = await open(page, context);
  await unit(page, 'Штук');
  await quantity(page).fill('2');
  await add(page);
  await added(page);
  await expect(page.getByText('Дар корзина: 2 штук')).toBeVisible();
  await shot(page, '003-AC15');
  await button(page, 'Зиёд кардан').click();
  await add(page);
  await expect(page.getByText('Дар корзина: 5 штук')).toBeVisible();
  await unit(page, 'Коробка');
  await quantity(page).fill('1 000');
  await add(page);
  await expect(page.getByText('Дар корзина: 1000 коробка, 5 штук')).toBeVisible();
  await shot(page, '003-AC17');
  expect(await lines(shop.id)).toEqual([{ unit: 'box', quantity: 1000 }, { unit: 'piece', quantity: 5 }]);
});

test('[003-AC7] [003-AC16] one price: its unit is chosen, the discount is shown', async ({ page, context }) => {
  const { shop } = await open(page, context, { boxPrice: 12000, piecesPerBox: 6, piecePrice: null, discountPrice: 9900, discountUntil: '2099-03-05' });
  await expect(page.getByRole('radio')).toHaveCount(1);
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(1);
  await expect(page.locator('s')).toHaveText('120,00 сомонӣ');
  await expect(page.getByRole('main')).toContainText('99,00 сомонӣ');
  await expect(page.getByRole('main')).toContainText('5 март 2099');
  await shot(page, '003-AC16');
  await shot(page, '003-AC7', '-product');
  await add(page);
  await added(page);
  expect(await lines(shop.id)).toEqual([{ unit: 'box', quantity: 1 }]);
});

test('[003-AC18] [003-AC37] a wrong quantity and too many together', async ({ page, context }) => {
  const { shop } = await open(page, context, {});
  for (const typed of ['', '0', '10001', '1,5']) {
    await quantity(page).fill(typed);
    await add(page);
    await sees(page, 'P44');
  }
  await shot(page, '003-AC18');
  expect(await lines(shop.id)).toEqual([]);
  await quantity(page).fill('9999');
  await add(page);
  await added(page);
  await quantity(page).fill('2');
  await add(page);
  await expect(page.getByText(text('P47').replace('{count}', '9999'))).toBeVisible();
  await shot(page, '003-AC37');
  expect(await lines(shop.id)).toEqual([{ unit: 'piece', quantity: 9999 }]);
});

test('[003-AC19] a double tap adds once, the next tap adds again', async ({ page, context }) => {
  const { shop } = await open(page, context, {});
  await quantity(page).fill('2');
  await button(page, 'Ба корзина').dblclick();
  await added(page);
  await expect(page.getByText('Дар корзина: 2 штук')).toBeVisible();
  expect(await lines(shop.id)).toEqual([{ unit: 'piece', quantity: 2 }]);
  await add(page);
  await expect(page.getByText('Дар корзина: 4 штук')).toBeVisible();
  await shot(page, '003-AC19');
});

test('[003-AC19] an add whose answer was lost is seen, and tapping again does not add twice', async ({ page, context }) => {
  const { shop } = await open(page, context, {});
  await quantity(page).fill('2');
  // The API does the work, the answer never arrives.
  await page.route('**/api/shop/lines', async (route) => { await route.fetch(); await route.abort(); }, { times: 1 });
  await add(page);
  await sees(page, 'P28');
  await expect(page.getByText('Дар корзина: 2 штук')).toBeVisible();
  await add(page);
  await added(page);
  await expect(page.getByText('Дар корзина: 2 штук')).toBeVisible();
  expect(await lines(shop.id)).toEqual([{ unit: 'piece', quantity: 2 }]);
});

test('[003-AC15] the browser’s way back to a product shows what is in the basket now', async ({ page, context }) => {
  const { firm } = await open(page, context, {});
  await add(page);
  await added(page);
  await page.locator('.post-head').click();
  await expect(page).toHaveURL(`/firms/${firm.id}`);
  await page.goBack();
  await expect(page.getByText('Дар корзина: 1 штук')).toBeVisible();
});

test('[003-AC14] [003-AC20] a product hidden meanwhile is P41, its link afterwards P31', async ({ page, context }) => {
  const { product, shop } = await open(page, context, { name: 'Чойи махфӣ' });
  await db.query('update products set hidden = true where id = $1', [product.id]);
  await add(page);
  await sees(page, 'P41');
  await shot(page, '003-AC20');
  expect(await lines(shop.id)).toEqual([]);
  await page.reload();
  await sees(page, 'P31');
  await expect(page.getByRole('main')).not.toContainText('махфӣ');
  await shot(page, '003-AC14');
});

test('[003-AC31] after a fault or without internet the typed number stays', async ({ page, context }) => {
  const { shop } = await open(page, context, {});
  await quantity(page).fill('7');
  await breakApi(page);
  await add(page);
  await sees(page, 'P28');
  await expect(quantity(page)).toHaveValue('7');
  await shot(page, '003-AC31');
  await repairApi(page);
  await context.setOffline(true);
  await add(page);
  await sees(page, 'P27');
  await expect(quantity(page)).toHaveValue('7');
  await context.setOffline(false);
  expect(await lines(shop.id)).toEqual([]);
});
