import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { db, givenAccount, givenCard, givenOrder, givenProduct, givenSignedIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

/** A new order of 2 boxes at 120 and 3 pieces at 12,50, opened for changing. */
async function opened(context: BrowserContext, page: Page, change: Parameters<typeof givenOrder>[3] = {}, before?: (s: { flour: string; oil: string; firm: string }) => Promise<unknown>) {
  const shop = await givenSignedIn(context);
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const flour = await givenProduct(firm.id, { name: 'Орд', boxPrice: 12000, piecesPerBox: 6, piecePrice: null });
  const oil = await givenProduct(firm.id, { name: 'Равған', piecePrice: 1250 });
  const order = await givenOrder(shop.id, firm.id, [{ ...flour, unit: 'box', piecesPerBox: 6, quantity: 2, price: 12000 }, { ...oil, code: null, quantity: 3, price: 1250 }], change);
  await before?.({ flour: flour.id, oil: oil.id, firm: firm.id });
  await page.goto(`/orders/${order.id}`);
  await page.getByRole('link', { name: 'Тағйир додан' }).click();
  await expect(page).toHaveURL(`/orders/${order.id}/change`);
  await expect(save(page)).toBeEnabled();
  return { shop, firm, flour, oil, order };
}
const save = (page: Page) => button(page, 'Нигоҳ доштан');
const line = (page: Page, name: string) => page.locator('.line', { hasText: name });
const stored = async (id: string) => (await db.query<{ total: string; payment: string; version: number }>('select total, payment, version from orders where id = $1', [id])).rows[0]!;
const same = async (id: string) => expect(await stored(id)).toMatchObject({ total: '27750', version: 1 });
const price = (id: string, dirams: number) => db.query('update products set piece_price = $2 where id = $1', [id, dirams]);

test("[004-AC21] today's prices, with what they were in the order", async ({ page, context }) => {
  await opened(context, page, {}, async (s) => {
    await price(s.oil, 1300);
    await db.query('update products set pieces_per_box = 5 where id = $1', [s.flour]);
  });
  await expect(line(page, 'Равған')).toContainText(text('P42').replace('{price}', '12,50 сомонӣ'));
  await expect(line(page, 'Орд')).toContainText(text('P45').replace('{new}', '5').replace('{old}', '6'));
  await expect(page.locator('.total')).toContainText('279,00 сомонӣ');
  await expect(page.getByRole('radio', { name: 'Нақд' })).toBeChecked();
  await shot(page, '004-AC21');
});

test('[004-AC22] new quantities, a line less and another payment are saved', async ({ page, context }) => {
  const s = await opened(context, page);
  await line(page, 'Орд').getByRole('button', { name: 'Гирифтан' }).click();
  await line(page, 'Равған').getByLabel('Миқдор').fill('5');
  await expect(page.locator('.total')).toContainText('62,50 сомонӣ');
  await page.getByText('Ба қарз', { exact: true }).click();
  await save(page).click();
  await expect(page).toHaveURL(`/orders/${s.order.id}?changed=1`);
  await sees(page, 'P68');
  await expect(page.getByRole('main')).toContainText('62,50 сомонӣ');
  await expect(page.getByRole('main')).not.toContainText('Коробка');
  expect(await stored(s.order.id)).toMatchObject({ total: '6250', payment: 'credit', version: 2 });
  await shot(page, '004-AC22');
});

test('[004-AC23] a product that is gone leaves the order', async ({ page, context }) => {
  const s = await opened(context, page, {}, (g) => db.query('update products set hidden = true where id = $1', [g.flour]));
  await expect(line(page, 'Орд')).toContainText(text('P41'));
  await sees(page, 'P51');
  await shot(page, '004-AC23');
  await save(page).click();
  await sees(page, 'P68');
  expect(await stored(s.order.id)).toMatchObject({ total: '3750', version: 2 });
});

test('[004-AC23] also an order whose every product is gone says so', async ({ page, context }) => {
  await opened(context, page, {}, (g) => db.query('update products set hidden = true where id in ($1, $2)', [g.flour, g.oil]));
  await sees(page, 'P51');
  await save(page).click();
  await sees(page, 'P54');
});

test('[004-AC24] nothing changed: the order stays as it was sent', async ({ page, context }) => {
  const s = await opened(context, page, {}, (g) => price(g.oil, 1300));
  await save(page).click();
  await expect(page).toHaveURL(`/orders/${s.order.id}`);
  await expect(page.getByText(text('P68'))).toHaveCount(0);
  await expect(page.getByRole('main')).toContainText('277,50 сомонӣ');
  await same(s.order.id);
  await shot(page, '004-AC24');
});

test('[004-AC25] nothing left is P54', async ({ page, context }) => {
  const s = await opened(context, page);
  for (const name of ['Орд', 'Равған']) await line(page, name).getByRole('button', { name: 'Гирифтан' }).click();
  await save(page).click();
  await sees(page, 'P54');
  await same(s.order.id);
  await shot(page, '004-AC25');
});

test('[004-AC26] a wrong number is P44', async ({ page, context }) => {
  const s = await opened(context, page);
  await line(page, 'Равған').getByLabel('Миқдор').fill('');
  await save(page).click();
  await expect(line(page, 'Равған')).toContainText(text('P44'));
  await same(s.order.id);
  await shot(page, '004-AC26');
});

test('[004-AC27] a price changed while the page was open: P53, what was typed stays', async ({ page, context }) => {
  const s = await opened(context, page);
  await line(page, 'Равған').getByLabel('Миқдор').fill('10');
  await line(page, 'Орд').getByRole('button', { name: 'Гирифтан' }).click();
  await price(s.oil.id, 1300);
  await save(page).click();
  await sees(page, 'P53');
  await expect(line(page, 'Равған').getByLabel('Миқдор')).toHaveValue('10');
  await expect(line(page, 'Орд')).toHaveCount(0);
  await expect(page.locator('.total')).toContainText('130,00 сомонӣ');
  await same(s.order.id);
  await shot(page, '004-AC27');
  await save(page).click();
  await sees(page, 'P68');
  expect(await stored(s.order.id)).toMatchObject({ total: '13000' });
});

test('[004-AC28] «ба карта» that the firm no longer takes', async ({ page, context }) => {
  const s = await opened(context, page, { payment: 'card' }, (g) => givenCard(g.firm, null));
  await expect(page.getByRole('radio')).toHaveCount(2);
  await save(page).click();
  await sees(page, 'P49');
  await same(s.order.id);
  await shot(page, '004-AC28');
  await page.getByText('Нақд', { exact: true }).click();
  await save(page).click();
  await sees(page, 'P68');
});

test('[004-AC39] the firm accepted while the shop was changing: P52 and the order as it is', async ({ page, context }) => {
  const s = await opened(context, page);
  await db.query(`update orders set status = 'accepted', version = 2, accepted_on = '2027-01-01', delivery_day = '2099-03-05' where id = $1`, [s.order.id]);
  await line(page, 'Равған').getByLabel('Миқдор').fill('9');
  await save(page).click();
  await expect(page).toHaveURL(`/orders/${s.order.id}?moved=1`);
  await sees(page, 'P52');
  await expect(page.getByRole('main')).toContainText('Қабул шуд');
  await expect(page.getByRole('link', { name: 'Тағйир додан' })).toHaveCount(0);
});

test('[004-AC41] a failure or no internet keeps what was typed', async ({ page, context }) => {
  const s = await opened(context, page);
  await line(page, 'Равған').getByLabel('Миқдор').fill('9');
  await breakApi(page);
  await save(page).click();
  await sees(page, 'P28');
  await repairApi(page);
  await context.setOffline(true);
  await save(page).click();
  await expect(page.getByText(text('P27'))).toBeVisible();
  await expect(line(page, 'Равған').getByLabel('Миқдор')).toHaveValue('9');
  await same(s.order.id);
});
