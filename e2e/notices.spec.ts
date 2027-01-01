import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { givenAccount, givenClaim, givenNotice, givenOrder, givenProduct, givenSignedIn, signIn } from './fixtures.js';
import { breakApi, button, direct, repairApi, sees, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'май', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const shown = (after: number) => { const [, month, date] = day(after).split('-').map(Number); return `${date} ${MONTHS[month! - 1]}`; };

async function given(change: Parameters<typeof givenOrder>[3] = {}) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  return { shop, firm, order: await givenOrder(shop.id, firm.id, [await givenProduct(firm.id)], change) };
}
async function as(context: BrowserContext, page: Page, id: string, path: string) {
  await context.clearCookies();
  await signIn(context, id);
  await page.goto(path);
}
/** The bell on the screen: the phone and the computer each have their own place for it. */
const bell = (page: Page) => page.locator('.bell:visible');
const rows = (page: Page) => page.locator('.notice');
const says = (code: Parameters<typeof text>[0], values: Record<string, string>) => Object.entries(values).reduce((line, [key, value]) => line.replace(`{${key}}`, value), text(code));

test('[004-AC42] the firm reads what the shop did', async ({ page, context }) => {
  const g = await given();
  await givenNotice(g.firm.id, g.order.id, 'P61', { minutesAgo: 9 });
  await as(context, page, g.shop.id, `/orders/${g.order.id}/change`);
  await page.getByText('Ба қарз', { exact: true }).click();
  await button(page, 'Нигоҳ доштан').click();
  await sees(page, 'P68');
  await button(page, 'Бекор кардани заявка').click();
  await button(page, 'Ҳа, бекор кардан').click();
  await expect(page.locator('.tag', { hasText: 'Бекор шуд' })).toBeVisible();
  await as(context, page, g.firm.id, '/notices');
  const values = { name: 'Мағозаи «Наврӯз»', number: String(g.order.number) };
  for (const [k, code] of (['P63', 'P62', 'P61'] as const).entries()) await expect(rows(page).nth(k)).toContainText(says(code, values));
  await shot(page, '004-AC42');
});

test('[004-AC43] the shop reads what the firm did', async ({ page, context }) => {
  const g = await given();
  await as(context, page, g.firm.id, '/orders');
  const act = async (action: string, body: object) => expect((await direct(page, 'POST', `/firm/orders/${g.order.id}/${action}`, body)).status).toBeLessThan(300);
  await act('accept', { version: 1, day: day(1) });
  await act('day', { version: 2, day: day(3) });
  await act('return', { version: 3, reason: 'Мол дар анбор нест' });
  const silent = await givenOrder(g.shop.id, g.firm.id, [await givenProduct(g.firm.id)]);
  expect((await direct(page, 'POST', `/firm/orders/${silent.id}/return`, { version: 1 })).status).toBeLessThan(300);
  await as(context, page, g.shop.id, '/notices');
  const values = { name: 'Орди Суғд', number: String(g.order.number) };
  await expect(rows(page)).toHaveCount(4);
  await expect(rows(page).nth(0)).toContainText(`«Орди Суғд» заявкаи № ${silent.number}-ро возврат кард`);
  await expect(rows(page).nth(0)).not.toContainText('Сабаб');
  await expect(rows(page).nth(1)).toContainText(says('P66', { ...values, reason: 'Мол дар анбор нест' }));
  await expect(rows(page).nth(2)).toContainText(says('P65', { ...values, day: shown(3) }));
  await expect(rows(page).nth(3)).toContainText(says('P64', { ...values, day: shown(1) }));
  await shot(page, '004-AC43');
});

test('[004-AC44] the number on every page, and it grows within a minute without reloading', async ({ page, context }) => {
  const g = await given();
  await givenNotice(g.firm.id, g.order.id, 'P61');
  for (const path of ['/orders', `/orders/${g.order.id}`, '/catalogue', '/catalogue/new', '/profile']) {
    await as(context, page, g.firm.id, path);
    await expect(bell(page), path).toHaveText('1');
  }
  await shot(page, '004-AC44');
  await page.evaluate(() => { (window as { same?: boolean }).same = true; });
  await givenNotice(g.firm.id, g.order.id, 'P62');
  await expect(bell(page)).toHaveText('2', { timeout: 60_000 });
  expect(await page.evaluate(() => (window as { same?: boolean }).same)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(bell(page)).toHaveText('2');
  await shot(page, '004-AC44', '-computer');
  await as(context, page, g.shop.id, '/firms');
  await expect(bell(page)).toHaveText('');
});

test('[004-AC44] the admin has no bell, and a failed question leaves the page alone', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin' });
  await page.goto('/admin/requests');
  await expect(page.getByRole('heading', { name: 'Дархостҳо' })).toBeVisible();
  await expect(page.locator('.bell')).toHaveCount(0);
  const g = await given();
  await as(context, page, g.firm.id, '/orders');
  await expect(bell(page)).toBeVisible();
  await breakApi(page);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(500);
  await expect(page.getByRole('link', { name: `№ ${g.order.number}` })).toBeVisible();
  await expect(page.getByText(text('P28'))).toHaveCount(0);
  await repairApi(page);
});

test('[004-AC45] own ones, newest first, the unread marked, and read by opening', async ({ page, context }) => {
  const g = await given();
  await givenNotice(g.firm.id, g.order.id, 'P61', { minutesAgo: 60, read: true });
  await givenNotice(g.firm.id, g.order.id, 'P62', { minutesAgo: 5 });
  await givenNotice(g.firm.id, g.order.id, 'P63', { minutesAgo: 1 });
  await givenNotice(g.shop.id, g.order.id, 'P67');
  await as(context, page, g.firm.id, '/orders');
  await expect(bell(page)).toHaveText('2');
  await bell(page).click();
  await expect(page).toHaveURL(/\/notices$/);
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).nth(0)).toContainText('бекор кард');
  await expect(rows(page).nth(0)).toContainText(/\d{1,2} \S+, \d\d:\d\d/);
  await expect(rows(page).nth(2)).toContainText('Заявкаи нав');
  await expect(rows(page).filter({ hasText: 'Нав' }).filter({ has: page.locator('.tag') })).toHaveCount(2);
  await expect(bell(page)).toHaveText('');
  await shot(page, '004-AC45');
  await page.reload();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('.notice .tag')).toHaveCount(0);
});

test('[004-AC46] a notification opens the order as it is now', async ({ page, context }) => {
  const g = await given({ status: 'cancelled' });
  await givenNotice(g.firm.id, g.order.id, 'P61');
  await as(context, page, g.firm.id, '/notices');
  await rows(page).getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/orders/${g.order.id}$`));
  await expect(page.locator('.tag', { hasText: 'Бекор шуд' })).toBeVisible();
  await shot(page, '004-AC46');
});

test('[004-AC47] P14 when there is none', async ({ page, context }) => {
  await givenSignedIn(context);
  await page.goto('/notices');
  await sees(page, 'P14');
  await shot(page, '004-AC47');
});

const taken = { status: 'accepted', acceptedOn: day(0), deliveryDay: day(1) } as const;
/** A move of delivery and return by the person signed in, on the order as it is now. */
async function move(page: Page, side: 'shop' | 'firm', id: string, action: string, body: object = {}) {
  const { version } = (await direct(page, 'GET', `/${side}/orders/${id}`)).body;
  expect((await direct(page, 'POST', `/${side}/orders/${id}/${action}`, { version, ...body })).status, action).toBeLessThan(300);
}

test('[005-AC33] the first confirmation is told to the other side, also after a return; the second to nobody', async ({ page, context }) => {
  const g = await given(taken);
  const after = await givenOrder(g.shop.id, g.firm.id, [await givenProduct(g.firm.id)], taken);
  await givenClaim(after.id, { state: 'rejected', answerBy: day(3), lines: [{ place: 0, quantity: 1 }] });
  await as(context, page, g.firm.id, '/orders');
  await move(page, 'firm', g.order.id, 'confirm');
  await as(context, page, g.shop.id, '/notices');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText(says('P80', { name: 'Орди Суғд', number: String(g.order.number) }));
  await shot(page, '005-AC33');
  await move(page, 'shop', g.order.id, 'confirm');
  await move(page, 'shop', after.id, 'confirm');
  await as(context, page, g.firm.id, '/notices');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText(says('P81', { name: 'Мағозаи «Наврӯз»', number: String(after.number) }));
  await shot(page, '005-AC33', '-firm');
  await move(page, 'firm', after.id, 'confirm');
  await as(context, page, g.shop.id, '/notices');
  await expect(rows(page)).toHaveCount(1);
});

test('[005-AC34] the firm reads of a return once, with the last day for its answer', async ({ page, context }) => {
  const g = await given(taken);
  await as(context, page, g.shop.id, '/orders');
  const [line] = (await direct(page, 'GET', `/shop/orders/${g.order.id}`)).body.lines as { id: string }[];
  await move(page, 'shop', g.order.id, 'claim', { lines: [{ id: line!.id, quantity: 1, reason: 'short' }] });
  await as(context, page, g.firm.id, '/notices');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText(says('P82', { name: 'Мағозаи «Наврӯз»', number: String(g.order.number), day: shown(3) }));
  await shot(page, '005-AC34');
});

test('[005-AC35] the shop reads the answer to its return, with the reason if there is one', async ({ page, context }) => {
  const g = await given();
  const waiting = async () => {
    const order = await givenOrder(g.shop.id, g.firm.id, [await givenProduct(g.firm.id)], { ...taken, status: 'claimed' });
    await givenClaim(order.id, { answerBy: day(3), lines: [{ place: 0, quantity: 1 }] });
    return order;
  };
  const [yes, no, silent] = [await waiting(), await waiting(), await waiting()];
  await as(context, page, g.firm.id, '/orders');
  await move(page, 'firm', yes.id, 'claim/accept');
  await move(page, 'firm', no.id, 'claim/reject', { reason: 'Мол дуруст буд' });
  await move(page, 'firm', silent.id, 'claim/reject');
  await as(context, page, g.shop.id, '/notices');
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).nth(0)).toContainText(`«Орди Суғд» возврати заявкаи № ${silent.number}-ро рад кард`);
  await expect(rows(page).nth(0)).not.toContainText('Сабаб');
  await expect(rows(page).nth(1)).toContainText(says('P84', { name: 'Орди Суғд', number: String(no.number), reason: 'Мол дуруст буд' }));
  await expect(rows(page).nth(2)).toContainText(says('P83', { name: 'Орди Суғд', number: String(yes.number) }));
  await shot(page, '005-AC35');
});
