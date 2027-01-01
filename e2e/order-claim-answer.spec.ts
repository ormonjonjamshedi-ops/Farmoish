import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenClaim, givenConfirmed, givenOrder, givenProduct, signIn, type GivenClaim } from './fixtures.js';
import { breakApi, button, fakeTiles, repairApi, sees, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const ACCEPT = 'Возвратро қабул кардан';
const REJECT = 'Возвратро рад кардан';
const YES = 'Ҳа, қабул кардан';
const NO_CLAIM = 'Ҳа, рад кардан';
const DELIVERED = 'Расондам';
const RECEIVED = 'Гирифтам, ҳамааш дуруст';
const CONFIRM = 'Тасдиқ кардан';
const PART: GivenClaim['lines'] = [{ place: 0, quantity: 2, reason: 'broken' }, { place: 1, quantity: 2, reason: 'short' }];
const ALL: GivenClaim['lines'] = [{ place: 0, quantity: 5 }, { place: 1, quantity: 2 }];

/** An order of 5 × 120,00 and 2 × 12,50 whose return waits for the firm; both sides had said the goods arrived. */
async function given(lines = PART) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const flour = await givenProduct(firm.id, { name: 'Орди навъи аъло' });
  const oil = await givenProduct(firm.id, { name: 'Равған 5 л' });
  const order = await givenOrder(shop.id, firm.id, [{ ...flour, quantity: 5, price: 12000 }, { ...oil, quantity: 2, price: 1250 }],
    { status: 'claimed', acceptedOn: day(-2), deliveryDay: day(-1) });
  await givenConfirmed(order.id, 'firm');
  await givenConfirmed(order.id, 'shop');
  await givenClaim(order.id, { answerBy: day(3), lines });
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
const goods = (page: Page) => page.getByRole('region', { name: 'Молҳо' });
const tag = (page: Page, name: string) => expect(page.locator('.tag').filter({ hasText: new RegExp(`^${name}$`) })).toBeVisible();
const stored = async (g: Given) => (await db.query<{ status: string; claim_state: string; claim_answer_reason: string | null; version: number }>(
  'select status, claim_state, claim_answer_reason, version from orders where id = $1', [g.order.id])).rows[0]!;
const told = async (g: Given) => (await db.query<{ code: string }>('select code from notices where order_id = $1', [g.order.id])).rows.map((n) => n.code);
const sure = async (page: Page, name: string, yes: string) => {
  await button(page, name).click();
  await button(page, yes).click();
};
/** Every other action on an order. */
const OTHERS = [DELIVERED, RECEIVED, 'Қабул кардан', 'Рӯзи дигар', 'Возврат кардан', 'Бекор кардани заявка'];

test.beforeEach(async ({ page }) => { await fakeTiles(page); });

test('[005-AC20] on a waiting return the firm has two buttons, the shop none', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await expect(button(page, ACCEPT)).toBeVisible();
  await expect(button(page, REJECT)).toBeVisible();
  for (const name of OTHERS) await expect(button(page, name), name).toHaveCount(0);
  await shot(page, '005-AC20');
  await open(context, page, g, 'shop');
  for (const name of [ACCEPT, REJECT, ...OTHERS]) await expect(button(page, name), name).toHaveCount(0);
  for (const name of ['Возврат додан', 'Гирифтам, вале камбудӣ ҳаст', 'Тағйир додан']) await expect(page.getByRole('link', { name }), name).toHaveCount(0);
  await shot(page, '005-AC20', '-shop');
});

test('[005-AC22] [005-AC26] a part accepted after P78, then both confirm anew', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, ACCEPT).click();
  await sees(page, 'P78');
  await shot(page, '005-AC22', '-ask');
  await button(page, 'Не').click();
  expect((await stored(g)).status).toBe('claimed');
  await sure(page, ACCEPT, YES);
  await tag(page, 'Қабул шуд');
  await sees(page, 'P88');
  await expect(goods(page)).toContainText('3 × 120,00 сомонӣ');
  await expect(goods(page)).toContainText('Ҳамагӣ: 360,00 сомонӣ');
  await expect(goods(page)).not.toContainText('Равған 5 л');
  // The confirmations from before the return do not count for the goods that are left.
  for (const code of ['P89', 'P90'] as const) await expect(page.getByText(text(code))).toHaveCount(0);
  await shot(page, '005-AC26');
  await sure(page, DELIVERED, CONFIRM);
  await sees(page, 'P89');
  await tag(page, 'Қабул шуд');
  await open(context, page, g, 'shop');
  await sees(page, 'P88');
  await sure(page, RECEIVED, CONFIRM);
  await tag(page, 'Успешно');
  await expect(main(page)).toContainText('Ҳамагӣ: 360,00 сомонӣ');
  await shot(page, '005-AC26', '-done');
});

test('[005-AC23] everything accepted: «Возврат», goods and sum stay', async ({ page, context }) => {
  const g = await given(ALL);
  await open(context, page, g, 'firm');
  await sure(page, ACCEPT, YES);
  await tag(page, 'Возврат');
  await expect(goods(page)).toContainText('Ҳамагӣ: 625,00 сомонӣ');
  for (const name of [ACCEPT, REJECT, ...OTHERS]) await expect(button(page, name), name).toHaveCount(0);
  await shot(page, '005-AC23', '-answer');
});

test('[005-AC24] [005-AC26] rejected after P79 with a reason both sides see, then both confirm anew', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, REJECT).click();
  await sees(page, 'P79');
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill('Мол дуруст буд');
  await shot(page, '005-AC24', '-ask');
  await button(page, NO_CLAIM).click();
  await tag(page, 'Қабул шуд');
  const refused = text('P91').replace('{reason}', 'Мол дуруст буд');
  await expect(main(page)).toContainText(refused);
  await sure(page, DELIVERED, CONFIRM);
  await sees(page, 'P89');
  await open(context, page, g, 'shop');
  await expect(main(page)).toContainText(refused);
  await expect(goods(page)).toContainText('Ҳамагӣ: 625,00 сомонӣ');
  await sure(page, RECEIVED, CONFIRM);
  await tag(page, 'Успешно');
});

test('[005-AC24] without a reason P91 ends after its first sentence', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await sure(page, REJECT, NO_CLAIM);
  await expect(main(page)).toContainText('Фирма возвратро рад кард');
  await expect(main(page)).not.toContainText('Фирма возвратро рад кард.');
  expect((await stored(g)).claim_answer_reason).toBeNull();
});

test('[005-AC18] a reason of 501 signs is P38 and stays on the screen', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, REJECT).click();
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill('а'.repeat(501));
  await button(page, NO_CLAIM).click();
  await expect(main(page)).toContainText(text('P38').replace('{max}', '500'));
  await expect(page.getByLabel('Сабаб (ихтиёрӣ)')).toHaveValue('а'.repeat(501));
  expect((await stored(g)).status).toBe('claimed');
  await shot(page, '005-AC18', '-answer');
});

test('[005-AC25] the last day ended while the page stood open: P52, and accepted by itself', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, REJECT).click();
  await db.query('update orders set claim_answer_by = $2 where id = $1', [g.order.id, day(-1)]);
  await button(page, NO_CLAIM).click();
  await sees(page, 'P52');
  await sees(page, 'P87');
  await tag(page, 'Қабул шуд');
  await expect(goods(page)).toContainText('Ҳамагӣ: 360,00 сомонӣ');
  expect((await stored(g)).claim_state).toBe('late');
  await shot(page, '005-AC25', '-late');
});

test('[005-AC31] a double tap, and an answer that was lost, count once and say nothing of a change', async ({ page, context }) => {
  for (const [name, yes, route, code] of [[ACCEPT, YES, '**/claim/accept', 'P83'], [REJECT, NO_CLAIM, '**/claim/reject', 'P84']] as const) {
    const g = await given();
    await open(context, page, g, 'firm');
    await page.route(route, async (r) => { await r.fetch(); await r.abort(); }, { times: 1 });
    await button(page, name).click();
    await button(page, yes).dblclick();
    await expect.poll(async () => (await stored(g)).version).toBe(2);
    await button(page, yes).click();
    await tag(page, 'Қабул шуд');
    await expect(page.getByText(text('P52'))).toHaveCount(0);
    expect((await stored(g)).version).toBe(2);
    expect(await told(g)).toEqual([code]);
  }
  await shot(page, '005-AC31', '-answer');
});

test('[005-AC32] a failure or no internet changes nothing and keeps the reason', async ({ page, context }) => {
  const g = await given();
  await open(context, page, g, 'firm');
  await button(page, REJECT).click();
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill('Мол дуруст буд');
  await breakApi(page);
  await button(page, NO_CLAIM).click();
  await sees(page, 'P28');
  await shot(page, '005-AC32', '-answer');
  await repairApi(page);
  await context.setOffline(true);
  await button(page, NO_CLAIM).click();
  await expect(page.getByText(text('P27'))).toBeVisible();
  await expect(page.getByLabel('Сабаб (ихтиёрӣ)')).toHaveValue('Мол дуруст буд');
  expect((await stored(g)).status).toBe('claimed');
});
