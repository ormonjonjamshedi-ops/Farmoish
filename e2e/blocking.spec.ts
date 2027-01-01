import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenClaim, givenLine, givenNotice, givenOrder, givenProduct, givenSignedIn, lastCode, ordersOf, signIn } from './fixtures.js';
import { button, direct, enterCode, fakeTiles, login, sees, setPassword, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const REASON = 'Ҳуҷҷати андоз кӯҳна шуд';
const P58 = text('P58').replace('{reason}', REASON);
const shut = { status: 'blocked', blockReason: REASON } as const;
const main = (page: Page) => page.getByRole('main');
const tag = (page: Page, name: string) => page.locator('.tag', { hasText: name });
const stateOf = async (id: string) => (await db.query<{ status: string; block_reason: string | null }>('select status, block_reason from accounts where id = $1', [id])).rows[0];
const orderStatus = async (id: string) => (await db.query<{ status: string }>('select status from orders where id = $1', [id])).rows[0]!.status;
async function as(context: BrowserContext, page: Page, id: string, path: string) {
  await context.clearCookies();
  await signIn(context, id);
  await page.goto(path);
}
async function pair(shopIs: Parameters<typeof givenAccount>[0] = {}, firmIs: Parameters<typeof givenAccount>[0] = {}) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»', ...shopIs });
  const firm = await givenAccount({ role: 'firm', name: `Орди Суғд ${Math.random().toString(36).slice(2, 8)}`, ...firmIs });
  return { shop, firm, product: await givenProduct(firm.id) };
}
test.beforeEach(async ({ page }) => { await fakeTiles(page); });

test('[004-AC48] [004-AC50] blocked with a reason after P70: new orders are cancelled, the other side hears it without the reason', async ({ page, context }) => {
  const g = await pair();
  const fresh = await givenOrder(g.shop.id, g.firm.id, [g.product]);
  const taken = await givenOrder(g.shop.id, g.firm.id, [g.product], { status: 'accepted', acceptedOn: day(0), deliveryDay: day(1) });
  await givenSignedIn(context, { role: 'admin' });
  await page.goto(`/admin/requests/${g.shop.id}`);
  await button(page, 'Маҳкам кардан').click();
  await sees(page, 'P70');
  await page.getByLabel('Сабаби маҳкам кардан').fill(REASON);
  await shot(page, '004-AC48');
  expect((await stateOf(g.shop.id))!.status).toBe('approved');
  await button(page, 'Ҳа, маҳкам кардан').click();
  await expect(tag(page, 'Маҳкам')).toBeVisible();
  await expect(main(page)).toContainText(REASON);
  await shot(page, '004-AC48', '-after');
  expect(await stateOf(g.shop.id)).toEqual({ status: 'blocked', block_reason: REASON });
  expect([await orderStatus(fresh.id), await orderStatus(taken.id)]).toEqual(['cancelled', 'accepted']);

  await as(context, page, g.firm.id, '/notices');
  await expect(page.locator('.notice')).toHaveCount(1);
  await expect(page.locator('.notice')).toContainText(text('P67').replace('{number}', String(fresh.number)));
  expect(await page.content()).not.toContain(REASON);
  await shot(page, '004-AC50');
  await page.goto(`/orders/${fresh.id}`);
  await expect(tag(page, 'Бекор шуд')).toBeVisible();
  expect(await page.content()).not.toContain(REASON);
});

test('[004-AC49] without a reason it is P59 and nothing is blocked', async ({ page, context }) => {
  const g = await pair();
  await givenSignedIn(context, { role: 'admin' });
  await page.goto(`/admin/requests/${g.firm.id}`);
  await button(page, 'Маҳкам кардан').click();
  await page.getByLabel('Сабаби маҳкам кардан').fill('   ');
  await button(page, 'Ҳа, маҳкам кардан').click();
  await sees(page, 'P59');
  await shot(page, '004-AC49');
  await page.getByLabel('Сабаби маҳкам кардан').fill('я'.repeat(501));
  await button(page, 'Ҳа, маҳкам кардан').click();
  await expect(page.locator('.error')).toContainText('500');
  expect((await stateOf(g.firm.id))!.status).toBe('approved');
  await button(page, 'Не').click();
  await expect(button(page, 'Маҳкам кардан')).toBeVisible();
});

test('[004-AC48] only an approved account can be blocked', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin' });
  for (const status of ['pending', 'rejected'] as const) {
    const account = await givenAccount({ status, reason: 'x' });
    await page.goto(`/admin/requests/${account.id}`);
    await expect(main(page).getByRole('heading', { name: 'Ҷавоб ба дархост' })).toBeVisible();
    await expect(button(page, 'Маҳкам кардан')).toHaveCount(0);
  }
});

test('[004-AC51] P58 with the reason on every page, and the own profile, orders and notices open', async ({ page, context }) => {
  const g = await pair(shut, shut);
  const order = await givenOrder(g.shop.id, g.firm.id, [g.product], { status: 'accepted', acceptedOn: day(0), deliveryDay: day(1) });
  await givenNotice(g.shop.id, order.id, 'P64', { day: day(1) });
  await givenNotice(g.firm.id, order.id, 'P61');
  for (const side of ['shop', 'firm'] as const) {
    await context.clearCookies();
    await signIn(context, g[side].id);
    for (const [path, shown] of [['/orders', `№ ${order.number}`], [`/orders/${order.id}`, 'Чоп'], ['/notices', String(order.number)], ['/profile', g[side].name]] as const) {
      await page.goto(path);
      await expect(main(page), path).toContainText(shown);
      await expect(main(page).getByText(P58), path).toHaveCount(1);
      await expect(main(page).getByText(P58), path).toBeVisible();
    }
  }
  await as(context, page, g.shop.id, '/orders');
  await expect(page.getByText(P58)).toBeVisible();
  await shot(page, '004-AC51');
  // A blocked firm still sees and changes its catalogue; only the shops do not see it.
  for (const path of ['/catalogue', '/catalogue/new', `/catalogue/${g.product.id}`]) {
    await as(context, page, g.firm.id, path);
    await expect(page, path).toHaveURL(path);
    await expect(page.getByText(P58), path).toHaveCount(1);
  }
  await page.getByLabel('Номи мол').fill('Равғани нав');
  await button(page, 'Нигоҳ доштан').click();
  await expect(page).toHaveURL('/catalogue');
  await expect(page.locator('.product')).toContainText('Равғани нав');
  await shot(page, '004-AC51', '-catalogue');
});

test('[004-AC51] [004-AC52] blocked while a page is open: the next step shows P58 and sends nothing', async ({ page, context }) => {
  const g = await pair();
  await givenLine(g.shop.id, g.firm.id, g.product);
  await as(context, page, g.shop.id, `/basket/${g.firm.id}`);
  await page.getByText('Нақд', { exact: true }).click();
  await db.query(`update accounts set status = 'blocked', block_reason = $2 where id = $1`, [g.shop.id, REASON]);
  await button(page, 'Фиристодан').click();
  await expect(page.getByText(P58)).toBeVisible();
  await expect(button(page, 'Фиристодан')).toHaveCount(0);
  expect(await ordersOf(g.shop.id)).toEqual([]);
});

test('[004-AC52] a blocked shop comes to its orders and sees P58 instead of firms, a catalogue and the basket', async ({ page, context }) => {
  const g = await pair({ ...shut, password: 'parol-2027' });
  await givenLine(g.shop.id, g.firm.id, g.product);
  await login(page, g.shop.phone, 'parol-2027');
  await expect(page).toHaveURL(/\/orders$/);
  for (const path of ['/firms', `/firms/${g.firm.id}`, `/firms/${g.firm.id}/${g.product.id}`, '/basket', `/basket/${g.firm.id}`]) {
    await page.goto(path);
    await expect(page.getByText(P58), path).toHaveCount(1);
    await expect(main(page), path).not.toContainText(g.product.name);
    await expect(main(page), path).not.toContainText(g.firm.name);
    await expect(main(page).getByRole('searchbox'), path).toHaveCount(0);
  }
  await shot(page, '004-AC52');
  for (const path of ['/shop/firms', `/shop/firms/${g.firm.id}`, '/shop/baskets']) expect(await direct(page, 'GET', path), path).toMatchObject({ status: 403, body: { code: 'P26' } });
  expect((await direct(page, 'POST', '/shop/orders', { key: crypto.randomUUID(), firmId: g.firm.id, payment: 'cash', seen: [] })).status).toBe(403);
  await context.clearCookies();
});

test('[004-AC53] a blocked firm is gone for shops and its products are «Дигар нест»', async ({ page, context }) => {
  const g = await pair({}, shut);
  await givenLine(g.shop.id, g.firm.id, g.product);
  await as(context, page, g.shop.id, `/firms?q=${encodeURIComponent(g.firm.name)}`);
  await sees(page, 'P40');
  await expect(page.locator('.firm-circle')).toHaveCount(0);
  await page.goto(`/firms/${g.firm.id}`);
  await sees(page, 'P40');
  await expect(main(page)).not.toContainText(g.firm.name);
  await page.goto(`/basket/${g.firm.id}`);
  await expect(main(page)).toContainText('Дигар нест');
  await expect(button(page, 'Фиристодан')).toHaveCount(0);
  expect(await page.content()).not.toContain(REASON);
  await shot(page, '004-AC53');
});

test('[004-AC54] accepted orders go on for both sides', async ({ page, context }) => {
  const g = await pair(shut, shut);
  const taken = (on: number, deliver: number) => ({ status: 'accepted', acceptedOn: day(on), deliveryDay: day(deliver) }) as const;
  const back = await givenOrder(g.shop.id, g.firm.id, [g.product], taken(0, 1));
  const late = await givenOrder(g.shop.id, g.firm.id, [g.product], taken(-3, -1));
  await as(context, page, g.firm.id, `/orders/${back.id}`);
  await expect(button(page, 'Рӯзи дигар')).toBeVisible();
  await shot(page, '004-AC54');
  await button(page, 'Возврат кардан').click();
  await button(page, 'Ҳа, возврат кардан').click();
  await expect(tag(page, 'Возврат')).toBeVisible();
  await as(context, page, g.shop.id, `/orders/${late.id}`);
  await button(page, 'Бекор кардани заявка').click();
  await button(page, 'Ҳа, бекор кардан').click();
  await expect(tag(page, 'Бекор шуд')).toBeVisible();
  await expect(page.getByText(P58)).toBeVisible();
});

test('[004-AC55] opened again: P58 is gone, firms and the basket are back, cancelled orders stay cancelled', async ({ page, context }) => {
  const g = await pair(shut);
  await givenLine(g.shop.id, g.firm.id, g.product);
  const order = await givenOrder(g.shop.id, g.firm.id, [g.product], { status: 'cancelled' });
  await givenSignedIn(context, { role: 'admin' });
  await page.goto(`/admin/requests/${g.shop.id}`);
  await button(page, 'Кушодан').click();
  await expect(button(page, 'Маҳкам кардан')).toBeVisible();
  await expect(tag(page, 'Иҷозат дода шуд')).toBeVisible();
  await expect(main(page)).not.toContainText(REASON);
  await shot(page, '004-AC55');
  expect(await stateOf(g.shop.id)).toEqual({ status: 'approved', block_reason: null });
  await as(context, page, g.shop.id, '/blocked');
  await expect(page).toHaveURL(/\/firms$/);
  await page.goto(`/basket/${g.firm.id}`);
  await expect(main(page)).toContainText(g.product.name);
  await expect(page.getByText(P58)).toHaveCount(0);
  expect(await orderStatus(order.id)).toBe('cancelled');
});

test('[004-AC56] the list «Маҳкам» with the reasons', async ({ page, context }) => {
  const g = await pair({ ...shut, name: 'Дӯкони Маҳкам 56' }, shut);
  const free = await givenAccount({ name: 'Дӯкони озод 56' });
  await givenSignedIn(context, { role: 'admin' });
  await page.goto('/admin/requests');
  await page.getByRole('link', { name: /^Маҳкам/ }).click();
  for (const { name } of [g.shop, g.firm]) await expect(page.locator('.request').filter({ hasText: name })).toContainText(REASON);
  await expect(main(page)).not.toContainText(free.name);
  await shot(page, '004-AC56');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '004-AC56', '-computer');
  await page.getByRole('link', { name: g.shop.name }).click();
  await expect(main(page)).toContainText(REASON);
  await page.getByRole('link', { name: 'Бозгашт' }).click();
  await expect(page).toHaveURL(/status=blocked/);
});

test('[004-AC57] a blocked person gets a code and a new password', async ({ page }) => {
  const shop = await givenAccount({ ...shut, password: 'parol-2026' });
  await page.goto('/forgot');
  await page.getByLabel('Рақами телефон').fill(shop.phone);
  await button(page, 'Фиристодани код').click();
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  await enterCode(page, await lastCode(shop.phone));
  await setPassword(page, 'parol-2027');
  await expect(page).toHaveURL(/\/orders$/);
  await expect(page.getByText(P58)).toBeVisible();
  await shot(page, '004-AC57');
});

test("[004-AC58] the firm's finished orders by month, this month first, also with 0", async ({ page, context }) => {
  const MONTHS = ['Январ', 'Феврал', 'Март', 'Апрел', 'Май', 'Июн', 'Июл', 'Август', 'Сентябр', 'Октябр', 'Ноябр', 'Декабр'];
  const g = await pair();
  const other = await givenAccount();
  const done = (shopId: string, at: string) => givenOrder(shopId, g.firm.id, [g.product], { status: 'done', doneAt: new Date(at) });
  // 20:00 in London on the last day of March is already April in Dushanbe.
  for (const [shopId, at] of [[g.shop.id, '2026-03-10T08:00:00Z'], [g.shop.id, '2026-03-20T08:00:00Z'], [other.id, '2026-03-21T08:00:00Z'], [other.id, '2026-03-31T20:00:00Z']] as const) await done(shopId, at);
  await givenSignedIn(context, { role: 'admin' });
  await page.goto(`/admin/requests/${g.firm.id}`);
  const [year, month] = day(0).split('-').map(Number);
  const rows = page.locator('.month');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText(`${MONTHS[month! - 1]} ${year}`);
  await expect(rows.nth(0)).toContainText('Заявкаҳо: 0');
  await expect(rows.nth(1)).toContainText('Апрел 2026');
  await expect(rows.nth(2)).toContainText('Март 2026');
  await expect(rows.nth(2)).toContainText('Заявкаҳо: 3');
  await expect(rows.nth(2)).toContainText('Мағозаҳо: 2');
  await shot(page, '004-AC58');
  await page.goto(`/admin/requests/${g.shop.id}`);
  await expect(button(page, 'Маҳкам кардан')).toBeVisible();
  await expect(rows).toHaveCount(0);
});

test('[005-AC36] a blocked shop returns goods, a blocked firm answers, and both confirm', async ({ page, context }) => {
  const g = await pair(shut, shut);
  const order = await givenOrder(g.shop.id, g.firm.id, [g.product], { status: 'accepted', acceptedOn: day(0), deliveryDay: day(1) });
  const sure = async (name: string, yes: string) => { await button(page, name).click(); await button(page, yes).click(); };
  await as(context, page, g.firm.id, `/orders/${order.id}`);
  await sure('Расондам', 'Тасдиқ кардан');
  await sees(page, 'P89');
  await as(context, page, g.shop.id, `/orders/${order.id}`);
  await page.getByRole('link', { name: 'Гирифтам, вале камбудӣ ҳаст' }).click();
  await page.getByRole('checkbox').check();
  await page.getByLabel('Миқдори возврат').fill('1');
  await page.locator('.choice', { hasText: 'Вайрон' }).click();
  await expect(page.getByText(P58)).toBeVisible();
  await shot(page, '005-AC36', '-form');
  await sure('Фиристодан', 'Ҳа, фиристодан');
  await expect(tag(page, 'Возврат дархост шуд')).toBeVisible();
  await as(context, page, g.firm.id, `/orders/${order.id}`);
  await sure('Возвратро қабул кардан', 'Ҳа, қабул кардан');
  await sees(page, 'P88');
  await sure('Расондам', 'Тасдиқ кардан');
  await sees(page, 'P89');
  await as(context, page, g.shop.id, `/orders/${order.id}`);
  await sure('Гирифтам, ҳамааш дуруст', 'Тасдиқ кардан');
  await expect(tag(page, 'Успешно')).toBeVisible();
  await expect(page.getByText(P58)).toBeVisible();
  await shot(page, '005-AC36');
});

test('[005-AC36] the three days run on for a blocked firm', async ({ page, context }) => {
  const g = await pair({}, shut);
  const order = await givenOrder(g.shop.id, g.firm.id, [g.product], { status: 'claimed', acceptedOn: day(-5), deliveryDay: day(-4) });
  await givenClaim(order.id, { answerBy: day(-1), lines: [{ place: 0, quantity: 1 }] });
  await as(context, page, g.firm.id, `/orders/${order.id}`);
  await sees(page, 'P87');
  await expect(tag(page, 'Қабул шуд')).toBeVisible();
  await expect(button(page, 'Возвратро рад кардан')).toHaveCount(0);
});

test('[005-AC37] blocking the shop and the firm leaves a waiting return', async ({ page, context }) => {
  const g = await pair();
  const order = await givenOrder(g.shop.id, g.firm.id, [g.product], { status: 'claimed', acceptedOn: day(0), deliveryDay: day(1) });
  await givenClaim(order.id, { answerBy: day(3), lines: [{ place: 0, quantity: 1 }] });
  await givenSignedIn(context, { role: 'admin' });
  for (const { id } of [g.shop, g.firm]) {
    await page.goto(`/admin/requests/${id}`);
    await button(page, 'Маҳкам кардан').click();
    await page.getByLabel('Сабаби маҳкам кардан').fill(REASON);
    await button(page, 'Ҳа, маҳкам кардан').click();
    await expect(tag(page, 'Маҳкам')).toBeVisible();
    expect(await orderStatus(order.id)).toBe('claimed');
  }
  await as(context, page, g.shop.id, `/orders/${order.id}`);
  await expect(tag(page, 'Возврат дархост шуд')).toBeVisible();
  await as(context, page, g.firm.id, `/orders/${order.id}`);
  await expect(tag(page, 'Возврат дархост шуд')).toBeVisible();
  await expect(button(page, 'Возвратро қабул кардан')).toBeVisible();
  await shot(page, '005-AC37');
});
