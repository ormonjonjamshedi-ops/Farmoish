import { expect, test } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { givenAccount, givenCard, givenFile, givenNotice, givenOrder, givenProduct, givenSignedIn, signIn } from './fixtures.js';
import { button, fakeTiles, sees, shot } from './helpers.js';

const CODE = '<img src=x onerror="window.hacked=1">';
const day = dushanbeDay(new Date());
test.beforeEach(async ({ page }) => { await fakeTiles(page); });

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
    // The admin has no page of orders at all: the link leads to the admin's own first page.
    if (role === 'admin') await expect(page).toHaveURL(/\/admin\/requests$/);
    else await sees(page, 'P26');
    if (role === 'firm') await shot(page, '004-AC59');
  }
});

test('[004-AC60] a visitor and an unapproved person get P26 instead of orders', async ({ page, context }) => {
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

test('[004-AC34] [004-AC51] a name, an address and a reason are text, never a program', async ({ page, context }) => {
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
  const safe = async (paths: string[]) => {
    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByText(CODE).first(), path).toBeVisible();
      expect(await page.evaluate(() => 'hacked' in window), path).toBe(false);
    }
  };
  await safe(['/orders', `/orders/${order.id}`]);
  await context.clearCookies();
  await signIn(context, shop.id);
  await safe(['/orders', `/orders/${order.id}`, '/notices']);
  await context.clearCookies();
  await signIn(context, shut.id);
  await safe(['/orders', '/blocked']);
  await context.clearCookies();
  await givenSignedIn(context, { role: 'admin' });
  await safe(['/admin/requests?status=blocked', `/admin/requests/${shut.id}`]);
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
