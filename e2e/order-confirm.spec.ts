import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenConfirmed, givenOrder, givenProduct, signIn } from './fixtures.js';
import { breakApi, button, fakeTiles, repairApi, sees, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const RECEIVED = 'Гирифтам, ҳамааш дуруст';
const DELIVERED = 'Расондам';
const YES = 'Тасдиқ кардан';

async function given(deliver = 1) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const order = await givenOrder(shop.id, firm.id, [await givenProduct(firm.id)], { status: 'accepted', acceptedOn: day(Math.min(deliver, 0)), deliveryDay: day(deliver) });
  return { shop, firm, order };
}
type Given = Awaited<ReturnType<typeof given>>;
async function open(context: BrowserContext, page: Page, g: Given, side: 'shop' | 'firm') {
  await context.clearCookies();
  await signIn(context, g[side].id);
  await page.goto(`/orders/${g.order.id}`);
  await expect(button(page, 'Чоп')).toBeEnabled();
}
const main = (page: Page) => page.getByRole('main');
const tag = (page: Page, name: string) => expect(page.locator('.tag', { hasText: name })).toBeVisible();
const stored = async (g: Given) => (await db.query<{ status: string; firm_confirmed_at: Date | null; shop_confirmed_at: Date | null; version: number }>(
  'select status, firm_confirmed_at, shop_confirmed_at, version from orders where id = $1', [g.order.id])).rows[0]!;
/** No button of any action on the order. */
const noActions = async (page: Page) => {
  for (const name of [DELIVERED, RECEIVED, YES, 'Қабул кардан', 'Рӯзи дигар', 'Возврат кардан', 'Бекор кардани заявка']) await expect(button(page, name), name).toHaveCount(0);
};
const sure = async (page: Page, name: string) => {
  await button(page, name).click();
  await button(page, YES).click();
};

test.beforeEach(async ({ page }) => { await fakeTiles(page); });

test('[005-AC1] [005-AC3] [005-AC4] the firm confirms after P71, the shop sees it and P73, then it is done', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, DELIVERED).click();
  await sees(page, 'P71');
  await expect(main(page)).not.toContainText(text('P73'));
  await shot(page, '005-AC1');
  expect((await stored(g)).firm_confirmed_at).toBeNull();
  await button(page, YES).click();
  await expect(main(page)).toContainText(text('P89'));
  await expect(button(page, DELIVERED)).toHaveCount(0);
  await open(context, page, g, 'shop');
  await expect(main(page)).toContainText(text('P89'));
  await button(page, RECEIVED).click();
  await sees(page, 'P72');
  await sees(page, 'P73');
  await shot(page, '005-AC4');
  await button(page, YES).click();
  await tag(page, 'Успешно');
  await shot(page, '005-AC3');
  await open(context, page, g, 'firm');
  await tag(page, 'Успешно');
  await noActions(page);
});

test('[005-AC2] [005-AC6] [005-AC5] the shop confirms first, after P72, before the promised day', async ({ page, context }) => {
  const g = await given(3);
  await open(context, page, g, 'shop');
  await button(page, RECEIVED).click();
  await sees(page, 'P72');
  await button(page, 'Не').click();
  expect((await stored(g)).shop_confirmed_at).toBeNull();
  await sure(page, RECEIVED);
  await expect(main(page)).toContainText(text('P90'));
  await expect(button(page, RECEIVED)).toHaveCount(0);
  await tag(page, 'Қабул шуд');
  await shot(page, '005-AC2');
  await shot(page, '005-AC6');
  await open(context, page, g, 'firm');
  await expect(main(page)).toContainText(text('P90'));
  await button(page, DELIVERED).click();
  await sees(page, 'P73');
  await button(page, YES).click();
  await tag(page, 'Успешно');
});

test('[005-AC5] after the promised day both still confirm', async ({ page, context }) => {
  const g = await given(-3);
  await open(context, page, g, 'firm');
  await sure(page, DELIVERED);
  await expect(main(page)).toContainText(text('P89'));
  await shot(page, '005-AC5');
  await open(context, page, g, 'shop');
  await sure(page, RECEIVED);
  await tag(page, 'Успешно');
});

test('[005-AC8] [005-AC9] [005-AC10] [005-AC11] what a confirmation leaves', async ({ page, context }) => {
  const byFirm = await given();
  await givenConfirmed(byFirm.order.id, 'firm');
  await open(context, page, byFirm, 'firm');
  await expect(button(page, 'Рӯзи дигар')).toHaveCount(0);
  await expect(button(page, 'Возврат кардан')).toBeVisible();
  await shot(page, '005-AC9');
  await button(page, 'Возврат кардан').click();
  await button(page, 'Ҳа, возврат кардан').click();
  await tag(page, 'Возврат');

  // The day is still ahead: only the shop's confirmation can have taken these away.
  const byShop = await given();
  await open(context, page, byShop, 'firm');
  for (const name of ['Рӯзи дигар', 'Возврат кардан']) await expect(button(page, name)).toBeVisible();
  await givenConfirmed(byShop.order.id, 'shop');
  await open(context, page, byShop, 'firm');
  for (const name of ['Рӯзи дигар', 'Возврат кардан']) await expect(button(page, name)).toHaveCount(0);
  await shot(page, '005-AC8');
  await shot(page, '005-AC10');

  for (const side of ['firm', 'shop'] as const) {
    const late = await given(-2);
    await open(context, page, late, 'shop');
    await expect(button(page, 'Бекор кардани заявка')).toBeVisible();
    await givenConfirmed(late.order.id, side);
    await open(context, page, late, 'shop');
    await expect(button(page, 'Бекор кардани заявка')).toHaveCount(0);
  }
  await shot(page, '005-AC11');
});

test('[005-AC7] the admin has the done order in the numbers of the month', async ({ page, context }) => {
  const g = await given();
  await givenConfirmed(g.order.id, 'firm');
  await open(context, page, g, 'shop');
  await sure(page, RECEIVED);
  await tag(page, 'Успешно');
  await context.clearCookies();
  const admin = await givenAccount({ role: 'admin' });
  await signIn(context, admin.id);
  await page.goto(`/admin/requests/${g.firm.id}`);
  await expect(page.locator('.month').first()).toContainText('Заявкаҳо: 1');
  await expect(page.locator('.month').first()).toContainText('Мағозаҳо: 1');
  await shot(page, '005-AC7');
});

test("[005-AC29] the other side confirmed since the page was opened: the confirmation counts", async ({ page, context, browser }) => {
  const g = await given();
  await open(context, page, g, 'shop');
  const other = await browser.newContext();
  const firm = await other.newPage();
  await open(other, firm, g, 'firm');
  await sure(firm, DELIVERED);
  await expect(main(firm)).toContainText(text('P89'));
  await other.close();
  await sure(page, RECEIVED);
  await tag(page, 'Успешно');
  await shot(page, '005-AC29');
});

test('[005-AC30] the order changed in another way meanwhile: P52 and the order as it is', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'shop');
  await button(page, RECEIVED).click();
  await db.query('update orders set delivery_day = $2, version = version + 1 where id = $1', [g.order.id, day(4)]);
  await button(page, YES).click();
  await sees(page, 'P52');
  expect((await stored(g)).shop_confirmed_at).toBeNull();
  await expect(button(page, RECEIVED)).toBeVisible();
  await shot(page, '005-AC30');
});

test('[005-AC31] a double tap, and an answer that was lost, count once and say nothing of a change', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await page.route('**/confirm', async (route) => { await route.fetch(); await route.abort(); }, { times: 1 });
  await button(page, DELIVERED).click();
  await button(page, YES).dblclick();
  await expect.poll(async () => (await stored(g)).version).toBe(2);
  // The answer was lost; pressing again is the same confirmation.
  await button(page, YES).click();
  await expect(main(page)).toContainText(text('P89'));
  await expect(page.getByText(text('P52'))).toHaveCount(0);
  expect((await stored(g)).version).toBe(2);
  expect((await db.query('select 1 from notices where order_id = $1', [g.order.id])).rowCount).toBe(1);
  await shot(page, '005-AC31');
});

test('[005-AC32] a failure or no internet changes nothing', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'shop');
  await button(page, RECEIVED).click();
  await breakApi(page);
  await button(page, YES).click();
  await sees(page, 'P28');
  await shot(page, '005-AC32');
  await repairApi(page);
  await context.setOffline(true);
  await button(page, YES).click();
  await expect(page.getByText(text('P27'))).toBeVisible();
  expect((await stored(g)).shop_confirmed_at).toBeNull();
});

test('[005-AC40] nothing to confirm on a done order', async ({ page, context }) => {
  const g = await given();
  await db.query("update orders set status = 'done', done_at = now() where id = $1", [g.order.id]);
  for (const side of ['firm', 'shop'] as const) {
    await open(context, page, g, side);
    await tag(page, 'Успешно');
    await noActions(page);
  }
  await shot(page, '005-AC40');
});
