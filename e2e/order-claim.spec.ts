import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenConfirmed, givenOrder, givenProduct, signIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const SHORT = 'Гирифтам, вале камбудӣ ҳаст';
const LATER = 'Возврат додан';
const SEND = 'Фиристодан';
const YES = 'Ҳа, фиристодан';
const FLOUR = 'Орди навъи аъло';
const OIL = 'Равған 5 л';

/** An accepted order of 5 × 120,00 and 2 × 12,50. */
async function given() {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const flour = await givenProduct(firm.id, { name: FLOUR });
  const oil = await givenProduct(firm.id, { name: OIL });
  const order = await givenOrder(shop.id, firm.id, [{ ...flour, quantity: 5, price: 12000 }, { ...oil, quantity: 2, price: 1250 }],
    { status: 'accepted', acceptedOn: day(0), deliveryDay: day(1) });
  return { shop, firm, order };
}
type Given = Awaited<ReturnType<typeof given>>;
async function open(context: BrowserContext, page: Page, g: Given, side: 'shop' | 'firm' = 'shop') {
  await context.clearCookies();
  await signIn(context, g[side].id);
  await page.goto(`/orders/${g.order.id}`);
  await expect(button(page, 'Чоп')).toBeEnabled();
}
const main = (page: Page) => page.getByRole('main');
const stored = async (g: Given) => (await db.query<{ status: string; claim_comment: string | null; version: number }>(
  'select status, claim_comment, version from orders where id = $1', [g.order.id])).rows[0]!;
/** The firm says «Расондам» on its own screen; it is saved when this returns. */
async function delivered(browser: Browser, g: Given) {
  const { version } = await stored(g);
  const other = await browser.newContext();
  const firm = await other.newPage();
  await open(other, firm, g, 'firm');
  await button(firm, 'Расондам').click();
  await button(firm, 'Тасдиқ кардан').click();
  await expect.poll(async () => (await stored(g)).version).toBe(version + 1);
  await other.close();
}
const form = async (context: BrowserContext, page: Page, g: Given, from = SHORT) => {
  await open(context, page, g);
  await page.getByRole('link', { name: from }).click();
  await expect(button(page, SEND)).toBeEnabled();
};
const item = (page: Page, name: string) => page.getByRole('group', { name });
const choose = (page: Page, name: string) => item(page, name).getByRole('checkbox', { name }).check();
const quantity = (page: Page, name: string, value: string) => item(page, name).getByLabel('Миқдори возврат').fill(value);
const reason = (page: Page, name: string, label: string) => item(page, name).locator('.choice', { hasText: label }).click();
const filled = async (page: Page, name: string, count: string, why: string) => {
  await choose(page, name);
  await quantity(page, name, count);
  await reason(page, name, why);
};

test('[005-AC12] [005-AC13] the two names of the button, all goods and none chosen, the sum follows', async ({ page, context }) => {
  const g = await given();
  await form(context, page, g);
  await expect(page.getByRole('checkbox')).toHaveCount(2);
  for (const box of await page.getByRole('checkbox').all()) await expect(box).not.toBeChecked();
  await expect(main(page)).toContainText('Маблағи возврат: 0,00 сомонӣ');
  await filled(page, FLOUR, '2', 'Вайрон');
  await filled(page, OIL, '1', 'Кам омад');
  await expect(main(page)).toContainText('Маблағи возврат: 252,50 сомонӣ');
  await expect(item(page, FLOUR).getByRole('radio')).toHaveCount(3);
  await expect(page.getByLabel('Шарҳ (ихтиёрӣ)')).toBeVisible();
  await shot(page, '005-AC13');
  await givenConfirmed(g.order.id, 'shop');
  await open(context, page, g);
  await expect(page.getByRole('link', { name: SHORT })).toHaveCount(0);
  await expect(page.getByRole('link', { name: LATER })).toBeVisible();
  await shot(page, '005-AC12');
});

test('[005-AC14] sent after P74 with the goods and the sum; «Не» keeps all', async ({ page, context }) => {
  const g = await given();
  await form(context, page, g);
  await filled(page, FLOUR, '2', 'Хато омад');
  await page.getByLabel('Шарҳ (ихтиёрӣ)').fill('Навъи дигар <b>омад</b>');
  await button(page, SEND).click();
  await sees(page, 'P74');
  for (const part of [FLOUR, '2 × 120,00 сомонӣ', 'Хато омад', 'Маблағи возврат: 240,00 сомонӣ']) await expect(main(page)).toContainText(part);
  await shot(page, '005-AC14', '-ask');
  await button(page, 'Не').click();
  await expect(page.getByLabel('Шарҳ (ихтиёрӣ)')).toHaveValue('Навъи дигар <b>омад</b>');
  expect((await stored(g)).status).toBe('accepted');
  await button(page, SEND).click();
  await button(page, YES).click();
  await expect(page.locator('.tag', { hasText: 'Возврат дархост шуд' })).toBeVisible();
  await expect(main(page)).toContainText('Навъи дигар <b>омад</b>');
  await expect(page.getByRole('link', { name: LATER })).toHaveCount(0);
  await shot(page, '005-AC14');
});

test('[005-AC15] [005-AC16] [005-AC17] [005-AC18] what is missing or wrong is said and nothing is sent', async ({ page, context }) => {
  const g = await given();
  await form(context, page, g);
  await button(page, SEND).click();
  await sees(page, 'P75');
  await shot(page, '005-AC15');
  await choose(page, FLOUR);
  await quantity(page, FLOUR, '2');
  await button(page, SEND).click();
  await sees(page, 'P77');
  await shot(page, '005-AC17');
  await reason(page, FLOUR, 'Вайрон');
  for (const wrong of ['', '0', '6', '1.5']) {
    await quantity(page, FLOUR, wrong);
    await button(page, SEND).click();
    await expect(main(page)).toContainText(text('P76').replace('{count}', '5'));
  }
  await shot(page, '005-AC16');
  await quantity(page, FLOUR, '5');
  await page.getByLabel('Шарҳ (ихтиёрӣ)').fill('а'.repeat(501));
  await button(page, SEND).click();
  await button(page, YES).click();
  await expect(main(page)).toContainText(text('P38').replace('{max}', '500'));
  await expect(page.getByLabel('Шарҳ (ихтиёрӣ)')).toHaveValue('а'.repeat(501));
  await shot(page, '005-AC18');
  expect((await stored(g)).status).toBe('accepted');
});

test('[005-AC21] no second return, also by its address', async ({ page, context }) => {
  const g = await given();
  await form(context, page, g);
  await filled(page, OIL, '1', 'Вайрон');
  await button(page, SEND).click();
  await button(page, YES).click();
  await expect(page.locator('.tag', { hasText: 'Возврат дархост шуд' })).toBeVisible();
  await page.goto(`/orders/${g.order.id}/return`);
  await sees(page, 'P52');
  await shot(page, '005-AC21');
});

test('[005-AC29] the firm confirmed since the form was opened: the return is sent', async ({ page, context, browser }) => {
  const g = await given();
  await form(context, page, g);
  await filled(page, OIL, '1', 'Вайрон');
  await delivered(browser, g);
  await button(page, SEND).click();
  await button(page, YES).click();
  await expect(page.locator('.tag', { hasText: 'Возврат дархост шуд' })).toBeVisible();
});

test('[005-AC30] the order became «Успешно» while the form was filled: P52', async ({ page, context, browser }) => {
  const g = await given();
  await givenConfirmed(g.order.id, 'shop');
  await form(context, page, g, LATER);
  await filled(page, OIL, '1', 'Вайрон');
  await delivered(browser, g);
  await button(page, SEND).click();
  await button(page, YES).click();
  await sees(page, 'P52');
  await expect(page.locator('.tag', { hasText: 'Успешно' })).toBeVisible();
  await shot(page, '005-AC30', '-return');
});

test('[005-AC31] [005-AC32] a failure, no internet and a lost answer: all typed stays, sent once', async ({ page, context }) => {
  const g = await given();
  await form(context, page, g);
  await filled(page, FLOUR, '3', 'Кам омад');
  await page.getByLabel('Шарҳ (ихтиёрӣ)').fill('Се кам');
  await button(page, SEND).click();
  await breakApi(page);
  await button(page, YES).click();
  await sees(page, 'P28');
  await shot(page, '005-AC32', '-return');
  await repairApi(page);
  await signIn(context, g.shop.id);
  await context.setOffline(true);
  await button(page, YES).click();
  await expect(page.getByText(text('P27'))).toBeVisible();
  await context.setOffline(false);
  await button(page, 'Не').click();
  await expect(item(page, FLOUR).getByLabel('Миқдори возврат')).toHaveValue('3');
  await expect(page.getByLabel('Шарҳ (ихтиёрӣ)')).toHaveValue('Се кам');
  expect((await stored(g)).status).toBe('accepted');
  await page.route('**/claim', async (route) => { await route.fetch(); await route.abort(); }, { times: 1 });
  await button(page, SEND).click();
  await button(page, YES).dblclick();
  await expect.poll(async () => (await stored(g)).status).toBe('claimed');
  await button(page, YES).click();
  await expect(page.locator('.tag', { hasText: 'Возврат дархост шуд' })).toBeVisible();
  await expect(page.getByText(text('P52'))).toHaveCount(0);
  expect((await stored(g)).version).toBe(2);
});
