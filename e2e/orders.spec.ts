import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { db, givenAccount, givenFile, givenLine, givenOrder, givenProduct, signIn } from './fixtures.js';
import { button, fakeTiles, marker, sees, shot } from './helpers.js';

/** A shop, a firm and an order of two lines between them. */
async function given(change: Parameters<typeof givenOrder>[3] = {}) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»', address: 'Душанбе, Рӯдакӣ 12' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const flour = await givenProduct(firm.id, { name: 'Орди навъи аъло', code: 'A-17' });
  const oil = await givenProduct(firm.id, { name: 'Равған 5 л' });
  const order = await givenOrder(shop.id, firm.id, [
    { ...flour, unit: 'box', piecesPerBox: 6, quantity: 2, price: 12000 }, { ...oil, quantity: 3, price: 1250 },
  ], change);
  return { shop, firm, flour, oil, order };
}
const as = async (context: BrowserContext, account: { id: string }) => { await context.clearCookies(); await signIn(context, account.id); };
const heading = (page: Page, number: number) => page.getByRole('heading', { name: `Заявкаи № ${number}` });
const loaded = (page: Page) => expect.poll(() => page.locator('.order-line img').evaluateAll((all) => all.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true);

test('[004-AC6] after sending the order opens with P50', async ({ page, context }) => {
  const shop = await givenAccount();
  const firm = await givenAccount({ role: 'firm' });
  await givenLine(shop.id, firm.id, await givenProduct(firm.id));
  await signIn(context, shop.id);
  await page.goto(`/basket/${firm.id}`);
  await page.getByText('Нақд', { exact: true }).click();
  await button(page, 'Фиристодан').click();
  await expect(page).toHaveURL(/\/orders\//);
  const { rows } = await db.query<{ number: number }>('select number from orders where shop_id = $1', [shop.id]);
  await expect(page.getByText(`Заявкаи № ${rows[0]!.number} фиристода шуд`)).toBeVisible();
  await shot(page, '004-AC6');
});

test('[004-AC14] the shop sees all of its order', async ({ page, context }) => {
  const g = await given({ status: 'accepted', payment: 'credit', acceptedOn: '2027-01-01', deliveryDay: '2099-03-05' });
  await as(context, g.shop);
  await page.goto(`/orders/${g.order.id}`);
  await expect(heading(page, g.order.number)).toBeVisible();
  for (const text of ['Қабул шуд', 'Фиристода шуд', 'Ба қарз', '5 март 2099', 'Орди навъи аъло', 'Коди мол: A-17', 'Коробка · 6 штук', '2 × 120,00 сомонӣ', '240,00 сомонӣ', 'Равған 5 л', '3 × 12,50 сомонӣ', '37,50 сомонӣ', '277,50 сомонӣ']) {
    await expect(page.getByRole('main')).toContainText(text);
  }
  await loaded(page);
  await shot(page, '004-AC14');
});

test("[004-AC15] the firm sees the shop's phone, place, address and photo", async ({ page, context }) => {
  await fakeTiles(page);
  const g = await given();
  await givenFile(g.shop.id, 'photo', 'shop.jpg');
  await as(context, g.firm);
  await page.goto(`/orders/${g.order.id}`);
  await expect(page.getByRole('link', { name: /\+992 \d{2} \d{3} \d{2} \d{2}/ }).first()).toHaveAttribute('href', `tel:+992${g.shop.phone}`);
  await expect(page.getByText('Душанбе, Рӯдакӣ 12')).toBeVisible();
  await expect(marker(page)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Сурати мағоза' })).toBeVisible();
  await shot(page, '004-AC15');
});

test("[004-AC16] the shop sees a blocked firm's name and phone", async ({ page, context }) => {
  const g = await given();
  await db.query(`update accounts set status = 'blocked', block_reason = 'Сабаби пинҳон' where id = $1`, [g.firm.id]);
  await as(context, g.shop);
  await page.goto(`/orders/${g.order.id}`);
  await expect(page.getByRole('main')).toContainText('Орди Суғд');
  await expect(page.locator(`a[href="tel:+992${g.firm.phone}"]`)).toBeVisible();
  await expect(page.getByText('Сабаби пинҳон')).toHaveCount(0);
  await shot(page, '004-AC16');
});

test('[004-AC17] a deleted product keeps its name and picture in the order', async ({ page, context }) => {
  const g = await given();
  await db.query('delete from products where firm_id = $1', [g.firm.id]);
  await as(context, g.shop);
  await page.goto(`/orders/${g.order.id}`);
  await expect(page.getByRole('main')).toContainText('Орди навъи аъло');
  await loaded(page);
  await shot(page, '004-AC17');
});

test('[004-AC18] «Чоп» prints the order without menu and buttons', async ({ page, context }) => {
  await fakeTiles(page);
  const g = await given();
  await page.addInitScript(() => { window.print = () => { document.body.dataset.printed = 'yes'; }; });
  await as(context, g.firm);
  await page.goto(`/orders/${g.order.id}`);
  await button(page, 'Чоп').click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('nav')).toBeHidden();
  await expect(page.locator('button:visible')).toHaveCount(0);
  for (const text of ['Орди Суғд', 'Мағозаи «Наврӯз»', 'Душанбе, Рӯдакӣ 12', '277,50 сомонӣ']) await expect(page.getByRole('main')).toContainText(text);
  for (const phone of [g.shop.phone, g.firm.phone]) await expect(page.locator(`a[href="tel:+992${phone}"]`)).toBeVisible();
  await page.screenshot({ path: 'changes/004-send-accept-order/evidence/004-AC18.png', fullPage: true });
});

test('[004-AC19] own orders from the menu, newest first, for the shop and the firm', async ({ page, context }) => {
  const g = await given({ status: 'accepted', acceptedOn: '2027-01-01', deliveryDay: '2099-03-05', minutesAgo: 60 });
  const newer = await givenOrder(g.shop.id, g.firm.id, [g.oil]);
  for (const [account, other] of [[g.shop, 'Орди Суғд'], [g.firm, 'Мағозаи «Наврӯз»']] as const) {
    await as(context, account);
    await page.goto('/profile');
    await page.getByRole('link', { name: 'Заявкаҳо' }).click();
    await expect(page).toHaveURL('/orders');
    const rows = page.locator('.order-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText(`№ ${newer.number}`);
    await expect(rows.nth(0)).toContainText('Фиристода шуд');
    await expect(rows.nth(0)).toContainText('25,00 сомонӣ');
    await expect(rows.nth(1)).toContainText(`№ ${g.order.number}`);
    await expect(rows.nth(1)).toContainText(other);
    await expect(rows.nth(1)).toContainText('5 март 2099');
    await shot(page, '004-AC19', account === g.shop ? '' : '-firm');
  }
  await page.getByRole('link', { name: `№ ${newer.number}` }).click();
  await expect(page).toHaveURL(`/orders/${newer.id}`);
});

test('[004-AC20] no orders is P14', async ({ page, context }) => {
  await as(context, await givenAccount());
  await page.goto('/orders');
  await sees(page, 'P14');
  await shot(page, '004-AC20');
});
