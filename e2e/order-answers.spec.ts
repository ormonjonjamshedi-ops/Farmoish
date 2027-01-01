import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenOrder, givenProduct, signIn } from './fixtures.js';
import { breakApi, button, fakeTiles, repairApi, sees, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'май', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const shown = (after: number) => { const [, month, date] = day(after).split('-').map(Number); return `${date} ${MONTHS[month! - 1]}`; };
const taken = (deliver: number, accepted = 0) => ({ status: 'accepted' as const, acceptedOn: day(accepted), deliveryDay: day(deliver) });

async function given(change: Parameters<typeof givenOrder>[3] = {}) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  return { shop, firm, order: await givenOrder(shop.id, firm.id, [await givenProduct(firm.id)], change) };
}
type Given = Awaited<ReturnType<typeof given>>;
async function open(context: BrowserContext, page: Page, g: Given, side: 'shop' | 'firm') {
  await context.clearCookies();
  await signIn(context, g[side].id);
  await page.goto(`/orders/${g.order.id}`);
  await expect(button(page, 'Чоп')).toBeEnabled();
}
const main = (page: Page) => page.getByRole('main');
const status = async (g: Given) => (await db.query<{ status: string }>('select status from orders where id = $1', [g.order.id])).rows[0]!.status;
const actions = ['Қабул кардан', 'Рӯзи дигар', 'Возврат кардан', 'Бекор кардани заявка'];
const offers = async (page: Page, names: string[]) => { for (const name of actions) await expect(button(page, name), name).toHaveCount(names.includes(name) ? 1 : 0); };
const choose = (page: Page, after: number) => page.locator('.choice', { hasText: shown(after) }).click();

test.beforeEach(async ({ page }) => { await fakeTiles(page); });

test('[004-AC29] the shop cancels a new order after P55', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'shop');
  await offers(page, ['Бекор кардани заявка']);
  await button(page, 'Бекор кардани заявка').click();
  await sees(page, 'P55');
  await shot(page, '004-AC29');
  expect(await status(g)).toBe('sent');
  await button(page, 'Ҳа, бекор кардан').click();
  await expect(page.locator('.tag', { hasText: 'Бекор шуд' })).toBeVisible();
  expect(await status(g)).toBe('cancelled');
});

test('[004-AC30] accepted with a day both sides see', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await expect(page.locator('.choice')).toHaveCount(8);
  await choose(page, 2);
  await shot(page, '004-AC30');
  await button(page, 'Қабул кардан').click();
  for (const side of ['firm', 'shop'] as const) {
    if (side === 'shop') await open(context, page, g, 'shop');
    await expect(page.locator('.tag', { hasText: 'Қабул шуд' })).toBeVisible();
    await expect(page.locator('.fact', { hasText: 'Рӯзи овардан' })).toContainText(shown(2));
  }
  await shot(page, '004-AC30', '-shop');
});

test('[004-AC31] without a day it is P56', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, 'Қабул кардан').click();
  await expect(main(page)).toContainText(text('P56').replace('{day}', shown(7)));
  expect(await status(g)).toBe('sent');
  await shot(page, '004-AC31');
});

test('[004-AC32] P69 only for a new order on credit', async ({ page, context }) => {
  const credit = await given({ payment: 'credit' });
  await open(context, page, credit, 'firm');
  await sees(page, 'P69');
  await shot(page, '004-AC32');
  await open(context, page, credit, 'shop');
  await expect(page.getByText(text('P69'))).toHaveCount(0);
  await open(context, page, await given(), 'firm');
  await expect(page.getByText(text('P69'))).toHaveCount(0);
});

test('[004-AC33] another day', async ({ page, context }) => {
  const g = await given(taken(1));
  await open(context, page, g, 'firm');
  await offers(page, ['Рӯзи дигар', 'Возврат кардан']);
  await button(page, 'Рӯзи дигар').click();
  await choose(page, 4);
  await shot(page, '004-AC33');
  await button(page, 'Нигоҳ доштан').click();
  await expect(page.locator('.fact', { hasText: 'Рӯзи овардан' })).toContainText(shown(4));
  await open(context, page, g, 'shop');
  await expect(page.locator('.fact', { hasText: 'Рӯзи овардан' })).toContainText(shown(4));
});

test('[004-AC34] [004-AC37] after the promised day: no other day for the firm, the shop may cancel', async ({ page, context }) => {
  const g = await given(taken(-1, -2));
  await open(context, page, g, 'firm');
  await offers(page, ['Возврат кардан']);
  await shot(page, '004-AC34');
  await open(context, page, g, 'shop');
  await offers(page, ['Бекор кардани заявка']);
  await shot(page, '004-AC37');
  await button(page, 'Бекор кардани заявка').click();
  await button(page, 'Ҳа, бекор кардан').click();
  await expect(page.locator('.tag', { hasText: 'Бекор шуд' })).toBeVisible();
});

test('[004-AC34] the promised day ended while the days stood open: P52 and no days any more', async ({ page, context }) => {
  const g = await given(taken(1, -2));
  await open(context, page, g, 'firm');
  await button(page, 'Рӯзи дигар').click();
  await choose(page, 2);
  await db.query('update orders set delivery_day = $2 where id = $1', [g.order.id, day(-1)]);
  await button(page, 'Нигоҳ доштан').click();
  await sees(page, 'P52');
  await expect(page.locator('.choice')).toHaveCount(0);
  await offers(page, ['Возврат кардан']);
});

test('[004-AC35] returned after P57 with a reason both sides see', async ({ page, context }) => {
  const g = await given(taken(1));
  await open(context, page, g, 'firm');
  await button(page, 'Возврат кардан').click();
  await sees(page, 'P57');
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill('Мол тамом шуд');
  await shot(page, '004-AC35');
  await button(page, 'Ҳа, возврат кардан').click();
  await expect(page.locator('.fact', { hasText: 'Сабаб' })).toContainText('Мол тамом шуд');
  await open(context, page, g, 'shop');
  await expect(page.locator('.tag', { hasText: 'Возврат' })).toBeVisible();
  await expect(page.locator('.fact', { hasText: 'Сабаб' })).toContainText('Мол тамом шуд');
});

test('[004-AC36] a reason of 501 signs is P38 and stays on the screen', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, 'Возврат кардан').click();
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill('а'.repeat(501));
  await button(page, 'Ҳа, возврат кардан').click();
  await expect(main(page)).toContainText(text('P38').replace('{max}', '500'));
  await expect(page.getByLabel('Сабаб (ихтиёрӣ)')).toHaveValue('а'.repeat(501));
  expect(await status(g)).toBe('sent');
  await shot(page, '004-AC36');
});

test('[004-AC38] on the promised day the shop cannot cancel', async ({ page, context }) => {
  await open(context, page, await given(taken(0)), 'shop');
  await offers(page, []);
  await expect(page.getByRole('link', { name: 'Тағйир додан' })).toHaveCount(0);
  await shot(page, '004-AC38');
});

test('[004-AC39] the shop changed the order before the firm accepted: P52 and the order as it is', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await choose(page, 1);
  await db.query(`update orders set version = 2, payment = 'credit' where id = $1`, [g.order.id]);
  await button(page, 'Қабул кардан').click();
  await sees(page, 'P52');
  await expect(page.locator('.fact', { hasText: 'Намуди пардохт' })).toContainText('Ба қарз');
  expect(await status(g)).toBe('sent');
  await shot(page, '004-AC39');
  // Now it was seen: the day is chosen anew and the order accepted.
  await expect(page.locator('.choice :checked')).toHaveCount(0);
  await choose(page, 1);
  await button(page, 'Қабул кардан').click();
  await expect(page.locator('.tag', { hasText: 'Қабул шуд' })).toBeVisible();
  await expect(page.getByText(text('P52'))).toHaveCount(0);
});

test('[004-AC40] a cancelled and a returned order offer nothing', async ({ page, context }) => {
  for (const state of ['cancelled', 'returned'] as const) {
    const g = await given({ status: state });
    for (const side of ['shop', 'firm'] as const) {
      await open(context, page, g, side);
      await offers(page, []);
      await expect(page.getByRole('link', { name: 'Тағйир додан' })).toHaveCount(0);
    }
  }
  await shot(page, '004-AC40');
});

test('[004-AC41] a failure or no internet changes nothing and keeps the choice', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await choose(page, 3);
  await breakApi(page);
  await button(page, 'Қабул кардан').click();
  await sees(page, 'P28');
  await shot(page, '004-AC41');
  await repairApi(page);
  await context.setOffline(true);
  await button(page, 'Қабул кардан').click();
  await expect(page.getByText(text('P27'))).toBeVisible();
  await expect(page.locator('.choice', { hasText: shown(3) }).getByRole('radio')).toBeChecked();
  expect(await status(g)).toBe('sent');
});
