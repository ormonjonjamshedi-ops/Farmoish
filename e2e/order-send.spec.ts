import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { db, givenAccount, givenCard, givenLine, givenProduct, givenSignedIn, linesOf, ordersOf } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

const ORDER = /\/orders\/[0-9a-f-]{36}/;

/** A shop with two pieces of one product at 12,50 in the basket of a new firm. */
async function filled(context: BrowserContext, page: Page) {
  const shop = await givenSignedIn(context);
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const product = await givenProduct(firm.id, { name: 'Равған 5 л' });
  await givenLine(shop.id, firm.id, product, { quantity: 2 });
  const open = async () => {
    await page.goto(`/basket/${firm.id}`);
    await expect(button(page, 'Фиристодан')).toBeEnabled();
  };
  await open();
  return { shop, firm, product, open };
}
const pay = (page: Page, name: 'Нақд' | 'Ба қарз' | 'Ба карта') => page.getByText(name, { exact: true }).click();
const send = (page: Page) => button(page, 'Фиристодан').click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name });

test('[004-AC4] two payments, none chosen, and the send button', async ({ page, context }) => {
  await filled(context, page);
  await expect(page.getByRole('radio')).toHaveCount(2);
  for (const name of ['Нақд', 'Ба қарз']) await expect(radio(page, name)).not.toBeChecked();
  await shot(page, '004-AC4');
});

test('[004-AC5] «Ба карта» only for a firm with a card and a number', async ({ page, context }) => {
  const s = await filled(context, page);
  await expect(radio(page, 'Ба карта')).toHaveCount(0);
  await givenCard(s.firm.id);
  await s.open();
  await expect(page.getByRole('radio')).toHaveCount(3);
  await expect(page.getByText('1234', { exact: false })).toHaveCount(0);
  await shot(page, '004-AC5');
});

test('[004-AC6] an order is made, the basket is empty, its page opens', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Нақд');
  await send(page);
  await expect(page).toHaveURL(ORDER);
  expect(await ordersOf(s.shop.id)).toMatchObject([{ payment: 'cash', total: '2500', status: 'sent' }]);
  expect(await linesOf(s.shop.id)).toEqual([]);
});

test('[004-AC7] no payment chosen, and a card taken away meanwhile', async ({ page, context }) => {
  const s = await filled(context, page);
  await send(page);
  await sees(page, 'P49');
  await shot(page, '004-AC7');
  await givenCard(s.firm.id);
  await s.open();
  await pay(page, 'Ба карта');
  await givenCard(s.firm.id, null);
  await send(page);
  await sees(page, 'P49');
  await expect(radio(page, 'Ба карта')).toHaveCount(0);
  expect(await ordersOf(s.shop.id)).toEqual([]);
});

test('[004-AC8] a product that is gone stays in the basket', async ({ page, context }) => {
  const s = await filled(context, page);
  const gone = await givenProduct(s.firm.id, { name: 'Чой', hidden: true });
  await givenLine(s.shop.id, s.firm.id, gone);
  await s.open();
  await sees(page, 'P51');
  await shot(page, '004-AC8');
  await pay(page, 'Ба қарз');
  await send(page);
  await expect(page).toHaveURL(ORDER);
  expect(await linesOf(s.shop.id)).toMatchObject([{ product_id: gone.id }]);
});

test('[004-AC9] only gone products: no way to send', async ({ page, context }) => {
  const s = await filled(context, page);
  await db.query('update products set hidden = true where id = $1', [s.product.id]);
  await page.reload();
  await sees(page, 'P41');
  await expect(button(page, 'Фиристодан')).toHaveCount(0);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await shot(page, '004-AC9');
});

test('[004-AC10] a price changed meanwhile: nothing is sent, the basket is read again', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Нақд');
  await db.query('update products set piece_price = 1300 where id = $1', [s.product.id]);
  await send(page);
  await sees(page, 'P48');
  await expect(page.locator('.line')).toContainText('13,00 сомонӣ');
  await expect(radio(page, 'Нақд')).toBeChecked();
  expect(await ordersOf(s.shop.id)).toEqual([]);
  await shot(page, '004-AC10');
  await send(page);
  await expect(page).toHaveURL(ORDER);
  expect(await ordersOf(s.shop.id)).toMatchObject([{ total: '2600' }]);
});

test('[004-AC10] a price that came with a number just typed was not seen: nothing is sent', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Нақд');
  await db.query('update products set piece_price = 1300 where id = $1', [s.product.id]);
  await page.getByLabel('Миқдор').fill('5');
  await send(page);
  await sees(page, 'P48');
  await expect(page.locator('.line')).toContainText('13,00 сомонӣ');
  expect(await ordersOf(s.shop.id)).toEqual([]);
  await send(page);
  await expect(page).toHaveURL(ORDER);
  expect(await ordersOf(s.shop.id)).toMatchObject([{ total: '6500' }]);
});

test('[004-AC11] a wrong number stops the sending, a number just typed is sent', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Нақд');
  await page.getByLabel('Миқдор').fill('0');
  await send(page);
  await sees(page, 'P44');
  await expect(page).toHaveURL(`/basket/${s.firm.id}`);
  expect(await ordersOf(s.shop.id)).toEqual([]);
  await shot(page, '004-AC11');
  await page.getByLabel('Миқдор').fill('5');
  await send(page);
  await expect(page).toHaveURL(ORDER);
  expect(await ordersOf(s.shop.id)).toMatchObject([{ total: '6250' }]);
});

test('[004-AC12] a double tap, and an answer that was lost, make one order', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Нақд');
  let lost = true;
  await page.route('**/api/shop/orders', async (route) => {
    if (!lost) return route.continue();
    lost = false;
    await route.fetch();
    await route.abort();
  });
  await send(page);
  await sees(page, 'P28');
  expect(await ordersOf(s.shop.id)).toHaveLength(1);
  await button(page, 'Фиристодан').dblclick();
  await expect(page).toHaveURL(ORDER);
  expect(await ordersOf(s.shop.id)).toHaveLength(1);
  await page.goto('/orders');
  await expect(page.locator('.order-row')).toHaveCount(1);
  await shot(page, '004-AC12');
});

test('[004-AC12] after a lost answer a basket read anew is another order', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Нақд');
  await page.route('**/api/shop/orders', async (route) => { await route.fetch(); await route.abort(); }, { times: 1 });
  await send(page);
  await sees(page, 'P28');
  await givenLine(s.shop.id, s.firm.id, await givenProduct(s.firm.id, { name: 'Чой' }));
  await page.getByLabel('Миқдор').fill('3');
  await page.getByLabel('Миқдор').press('Enter');
  await expect(page.locator('.line')).toContainText('Чой');
  await send(page);
  await expect(page).toHaveURL(ORDER);
  await expect(page.getByRole('main')).toContainText('Чой');
  expect(await ordersOf(s.shop.id)).toHaveLength(2);
});

test('[004-AC13] a failure or no internet keeps the basket and the choice', async ({ page, context }) => {
  const s = await filled(context, page);
  await pay(page, 'Ба қарз');
  await breakApi(page);
  await send(page);
  await sees(page, 'P28');
  await shot(page, '004-AC13');
  await repairApi(page);
  await context.setOffline(true);
  await send(page);
  await expect(page.getByText(text('P27'))).toBeVisible();
  await expect(radio(page, 'Ба қарз')).toBeChecked();
  await expect(page.locator('.line')).toHaveCount(1);
  expect(await ordersOf(s.shop.id)).toEqual([]);
});
