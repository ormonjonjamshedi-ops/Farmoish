import { expect, test, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenCard, givenClaim, givenFile, givenNotice, givenOrder, givenProduct, givenSignedIn, signIn, type GivenOrder } from './fixtures.js';
import { button, direct, fakeTiles, sees, shot, text } from './helpers.js';

const CODE = '<img src=x onerror="window.hacked=1">';
const day = dushanbeDay(new Date());
test.beforeEach(async ({ page }) => { await fakeTiles(page); });
/** Every page shows the code as letters and runs none of it. */
async function safe(page: Page, paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByText(CODE).first(), path).toBeVisible();
    expect(await page.evaluate(() => 'hacked' in window), path).toBe(false);
  }
}

async function secretOrder() {
  const shop = await givenAccount({ name: 'Мағозаи махфӣ', address: 'Кӯчаи махфӣ 7' });
  const firm = await givenAccount({ role: 'firm', name: 'Фирмаи махфӣ' });
  await givenCard(firm.id);
  const order = await givenOrder(shop.id, firm.id, [await givenProduct(firm.id, { name: 'Чойи махфӣ' })], { payment: 'card' });
  await givenNotice(firm.id, order.id, 'P61');
  return { shop, firm, order };
}

test("[004-AC59] another's order by a direct link: P26 and not one word of it, also for the admin", async ({ page, context }) => {
  const { order } = await secretOrder();
  for (const role of ['shop', 'firm', 'admin'] as const) {
    await context.clearCookies();
    await givenSignedIn(context, { role });
    for (const path of [`/orders/${order.id}`, `/orders/${order.id}/change`, '/orders', '/notices']) {
      // Everything the server sends for the link, also what no one would see on the screen.
      expect(await (await page.request.get(path)).text(), `${role} ${path}`).not.toContain('махфӣ');
    }
    await page.goto(`/orders/${order.id}`);
    await sees(page, 'P26');
    if (role === 'firm') await shot(page, '004-AC59');
  }
});

test('[004-AC60] a visitor gets P26 instead of orders, a left-over session of an unapproved person is over', async ({ page, context }) => {
  const { order } = await secretOrder();
  for (const status of [undefined, 'pending', 'rejected'] as const) {
    await context.clearCookies();
    if (status) await givenSignedIn(context, { status, reason: 'x' });
    for (const path of ['/orders', `/orders/${order.id}`, '/notices']) {
      expect(await (await page.request.get(path)).text(), `${status} ${path}`).not.toContain('махфӣ');
      await page.goto(path);
      // Such a person cannot sign in; a session left over from before is over.
      if (status) await expect(page).toHaveURL(/\/login$/);
      else await sees(page, 'P26');
    }
    if (!status) await shot(page, '004-AC60');
  }
});

test("[004-AC61] a firm's order page names no documents of the shop, and a shop's page no card of the firm", async ({ page, context }) => {
  const { shop, firm, order } = await secretOrder();
  const paper = await givenFile(shop.id, 'document', 'патенти махфӣ.jpg');
  await signIn(context, firm.id);
  const note = await (await page.request.get(`/orders/${order.id}`)).text();
  for (const secret of [paper, 'патенти махфӣ']) expect(note).not.toContain(secret);
  await page.goto(`/files/${paper}`);
  await sees(page, 'P26');
  await shot(page, '004-AC61');
  await context.clearCookies();
  await signIn(context, shop.id);
  for (const path of ['/orders', `/orders/${order.id}`, `/orders/${order.id}/change`, `/firms/${firm.id}`]) {
    const sent = await (await page.request.get(path)).text();
    expect(sent, path).not.toContain('1234567890123456');
    expect(sent, path).not.toContain('900112233');
  }
});

test('[004-AC35] [004-AC51] a name, an address and a reason are text, never a program', async ({ page, context }) => {
  const shop = await givenAccount({ name: CODE, address: CODE });
  const firm = await givenAccount({ role: 'firm', name: CODE });
  const order = await givenOrder(shop.id, firm.id, [await givenProduct(firm.id, { name: CODE })]);
  await signIn(context, firm.id);
  await page.goto(`/orders/${order.id}`);
  await button(page, 'Возврат кардан').click();
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill(CODE);
  await button(page, 'Ҳа, возврат кардан').click();
  await expect(page.locator('.fact', { hasText: 'Сабаб' })).toContainText(CODE);
  const shut = await givenAccount({ status: 'blocked', blockReason: CODE });
  await safe(page, ['/orders', `/orders/${order.id}`]);
  await context.clearCookies();
  await signIn(context, shop.id);
  await safe(page, ['/orders', `/orders/${order.id}`, '/notices']);
  await context.clearCookies();
  await signIn(context, shut.id);
  await safe(page, ['/orders', '/blocked']);
  await context.clearCookies();
  await givenSignedIn(context, { role: 'admin' });
  await safe(page, ['/admin/requests?status=blocked', `/admin/requests/${shut.id}`]);
});

test('[004-AC63] the order page offers each side only its own actions', async ({ page, context }) => {
  const shop = await givenAccount();
  const firm = await givenAccount({ role: 'firm' });
  const order = await givenOrder(shop.id, firm.id, [await givenProduct(firm.id)], { status: 'accepted', acceptedOn: day, deliveryDay: day });
  await signIn(context, shop.id);
  await page.goto(`/orders/${order.id}`);
  await expect(button(page, 'Чоп')).toBeEnabled();
  for (const name of ['Қабул кардан', 'Рӯзи дигар', 'Возврат кардан']) await expect(button(page, name)).toHaveCount(0);
  await shot(page, '004-AC63');
});

const MOVES = { shop: ['confirm', 'claim'], firm: ['confirm', 'claim/accept', 'claim/reject'] } as const;
/** An order whose every word is secret, in the status asked for; a waiting one has its return. */
async function secretIn(status: GivenOrder['status']) {
  const shop = await givenAccount({ name: 'Мағозаи махфӣ', address: 'Кӯчаи махфӣ 7' });
  const firm = await givenAccount({ role: 'firm', name: 'Фирмаи махфӣ' });
  const order = await givenOrder(shop.id, firm.id, [await givenProduct(firm.id, { name: 'Чойи махфӣ' })], { status, ...(status !== 'sent' && { acceptedOn: day, deliveryDay: day }) });
  if (status === 'claimed') await givenClaim(order.id, { answerBy: day, comment: 'Шарҳи махфӣ', lines: [{ place: 0, quantity: 1 }] });
  return { shop, firm, order };
}
const wholeOrder = async (id: string) => JSON.stringify([
  (await db.query('select * from orders where id = $1', [id])).rows,
  (await db.query('select * from order_claim_lines where order_id = $1', [id])).rows,
  (await db.query('select * from notices where order_id = $1', [id])).rows,
]);
/** Asked without the screen: P26, not one word of the order, and nothing changed. */
async function refused(page: Page, id: string, side: 'shop' | 'firm', who: string) {
  const before = await wholeOrder(id);
  for (const action of MOVES[side]) {
    const answer = await direct(page, 'POST', `/${side}/orders/${id}/${action}`, { version: 1, lines: [] });
    expect([401, 403], `${who} ${action}`).toContain(answer.status);
    expect(answer.body.code, `${who} ${action}`).toBe('P26');
    expect(JSON.stringify(answer.body)).not.toContain('махфӣ');
  }
  expect(await wholeOrder(id), who).toBe(before);
}

test('[005-AC38] a visitor, an unapproved person, strangers and the admin: P26 for every move and for the form', async ({ page, context }) => {
  for (const status of ['accepted', 'claimed'] as const) {
    const { order } = await secretIn(status);
    for (const who of [undefined, { status: 'pending' }, { status: 'rejected', reason: 'x' }, { role: 'shop' }, { role: 'firm' }, { role: 'admin' }] as const) {
      for (const side of ['shop', 'firm'] as const) {
        await context.clearCookies();
        // An unapproved session ends with the first question, so each side is asked with a new one.
        await page.goto('/login');
        if (who) await givenSignedIn(context, { role: side, ...who });
        await refused(page, order.id, side, `${JSON.stringify(who)} on ${status}`);
      }
      await context.clearCookies();
      if (who) await givenSignedIn(context, who);
      expect(await (await page.request.get(`/orders/${order.id}/return`)).text()).not.toContain('махфӣ');
    }
  }
  const { order } = await secretIn('accepted');
  await context.clearCookies();
  await givenSignedIn(context);
  await page.goto(`/orders/${order.id}/return`);
  await sees(page, 'P26');
  await shot(page, '005-AC38');
});

test("[005-AC39] the other role's move on an own order is P26 in every status", async ({ page, context }) => {
  for (const status of ['sent', 'accepted', 'claimed', 'done', 'returned', 'cancelled'] as const) {
    const { shop, firm, order } = await secretIn(status);
    for (const [id, other] of [[shop.id, 'firm'], [firm.id, 'shop']] as const) {
      await context.clearCookies();
      await signIn(context, id);
      await page.goto('/orders');
      await refused(page, order.id, other, `${other}'s move on ${status}`);
    }
  }
  const { firm, order } = await secretIn('accepted');
  await context.clearCookies();
  await signIn(context, firm.id);
  await page.goto(`/orders/${order.id}/return`);
  await sees(page, 'P26');
  await shot(page, '005-AC39');
});

test('[005-AC19] [005-AC24] [005-AC35] a comment and a reason of a return are text, never a program', async ({ page, context }) => {
  const shop = await givenAccount({ name: CODE });
  const firm = await givenAccount({ role: 'firm', name: CODE });
  const order = await givenOrder(shop.id, firm.id, [await givenProduct(firm.id, { name: CODE })], { status: 'accepted', acceptedOn: day, deliveryDay: day });
  const notHacked = async () => expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  await signIn(context, shop.id);
  await safe(page, [`/orders/${order.id}/return`]);
  await page.getByRole('checkbox').check();
  await page.getByLabel('Миқдори возврат').fill('1');
  await page.locator('.choice', { hasText: 'Вайрон' }).click();
  await page.getByLabel('Шарҳ (ихтиёрӣ)').fill(CODE);
  await button(page, 'Фиристодан').click();
  await expect(page.locator('.comment')).toContainText(CODE);
  await notHacked();
  await button(page, 'Ҳа, фиристодан').click();
  await expect(page.locator('.tag', { hasText: 'Возврат дархост шуд' })).toBeVisible();
  await expect(page.locator('.comment')).toContainText(CODE);
  await notHacked();
  await context.clearCookies();
  await signIn(context, firm.id);
  await safe(page, ['/notices', `/orders/${order.id}`]);
  await expect(page.locator('.comment')).toContainText(CODE);
  await button(page, 'Возвратро рад кардан').click();
  await page.getByLabel('Сабаб (ихтиёрӣ)').fill(CODE);
  await button(page, 'Ҳа, рад кардан').click();
  await expect(page.getByText(text('P91').replace('{reason}', CODE))).toBeVisible();
  await notHacked();
  await context.clearCookies();
  await signIn(context, shop.id);
  await safe(page, ['/notices', `/orders/${order.id}`]);
  await expect(page.getByText(text('P91').replace('{reason}', CODE))).toBeVisible();
});
