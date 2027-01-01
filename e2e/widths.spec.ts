import { expect, test, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { givenAccount, givenCard, givenClaim, givenConfirmed, givenFile, givenLine, givenNotice, givenOrder, givenProduct, lastCode, newPhone, signIn } from './fixtures.js';
import { fakeTiles } from './helpers.js';

const LONG = 'Ҷамъиятидорииномаҳдуд'.repeat(9);
const WIDTHS = [390, 768, 900, 1200, 1440];

/** No screen scrolls sideways, and no text or button sticks out of its own box. */
async function fits(page: Page, name: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    const out = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth - window.innerWidth;
      const sticking = [...document.querySelectorAll('.button, .tag, .status .name, .lang button, h1, h2, dd, .title, .price, .text, .note, .error, .content, .card, .board, .notice, .month, .choice, .order-line, .bell, .unread-count, .fact, .comment, .total, .claim-line, .claim-pick, .claim-pick .about')]
        .filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && e.clientWidth > 0)
        .map((e) => `${e.className || e.tagName}: ${e.textContent!.slice(0, 40)}`);
      return { wide: Math.max(0, wide), sticking };
    });
    expect(out, `${name} at ${width}`).toEqual({ wide: 0, sticking: [] });
  }
}

for (const lang of ['tg', 'ru'] as const) {
  test.describe(`Must NOT: sideways scrolling, ${lang}`, () => {
    test.beforeEach(async ({ page, context }) => {
      await fakeTiles(page);
      await context.addCookies([{ name: 'lang', value: lang, url: 'http://localhost:3100' }]);
    });

    test(`[001-AC45] screens outside an account fit, ${lang}`, async ({ page }) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
      for (const path of ['/', '/register', '/register/firm', '/register/shop', '/login', '/forgot', '/no-access', '/failed']) {
        await page.goto(path);
        await fits(page, path);
      }
      expect(problems).toEqual([]);
    });

    test(`[001-AC45] code, form and answer screens fit, ${lang}`, async ({ page }) => {
      const phone = newPhone();
      await page.goto('/register/shop');
      await page.locator('input[type=tel]').fill(phone);
      await page.locator('button[type=submit]').click();
      await expect(page.locator('.code')).toBeVisible();
      await fits(page, 'code');
      await page.locator('.code input').fill(await lastCode(phone));
      await page.locator('button[type=submit]').click();
      await expect(page.locator('.map-box')).toBeVisible();
      await page.locator('input[type=file]').first().setInputFiles({ name: `${LONG}.pdf`, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1') });
      await page.locator('button[type=submit]').click();
      await expect(page.locator('.error').first()).toBeVisible();
      await fits(page, 'form with mistakes');
    });

    test(`[001-AC26] [001-AC48] screens inside an account fit, also with a long name, ${lang}`, async ({ page, context }) => {
      const base = { lang, name: LONG, address: LONG };
      const shop = await givenAccount({ ...base, password: 'x', temporary: false });
      await givenFile(shop.id, 'document', `${LONG}.jpg`);
      await givenFile(shop.id, 'photo');
      const waiting = await givenAccount({ ...base, status: 'pending' });
      const firm = await givenAccount({ ...base, status: 'pending', role: 'firm' });
      await givenAccount({ ...base, role: 'firm', size: 'large', temporary: true, smsState: 'failed' });
      const rejected = await givenAccount({ ...base, status: 'rejected', reason: LONG, smsState: 'failed' });
      const temporary = await givenAccount({ temporary: true });
      const admin = await givenAccount({ role: 'admin' });
      await signIn(context, shop.id);
      await page.goto('/profile');
      await fits(page, 'shop profile');
      await signIn(context, temporary.id);
      await page.goto('/password');
      await fits(page, 'own password');
      await signIn(context, admin.id);
      const paths = ['', '?status=approved', '?status=rejected', `/${waiting.id}`, `/${firm.id}`, `/${rejected.id}`].map((end) => `/admin/requests${end}`);
      for (const path of [...paths, '/admin/firms/new']) {
        await page.goto(path);
        await expect(page.locator('.bone')).toHaveCount(0);
        await fits(page, path);
      }
      await page.goto(`/admin/requests/${waiting.id}`);
      await page.locator('.button.danger').click();
      await page.locator('.button.danger').click();
      await fits(page, 'rejection without a reason');
    });

    test(`[002-AC1] [002-AC31] the catalogue fits, also with a name of 100 characters, ${lang}`, async ({ page, context }) => {
      const name = LONG.slice(0, 100);
      const firm = await givenAccount({ lang, role: 'firm', name: LONG });
      const most = { name, code: 'W'.repeat(50), description: LONG, boxPrice: 99_999_999, piecesPerBox: 10_000, piecePrice: 99_999_999, discountPrice: 99_999_998, discountUntil: '2099-09-30', hidden: true };
      const product = await givenProduct(firm.id, most);
      await givenProduct(firm.id, { ...most, code: null, hidden: false });
      await signIn(context, firm.id);
      for (const path of ['/catalogue', '/catalogue?q=zzz', '/catalogue/new', `/catalogue/${product.id}`, '/profile']) {
        await page.goto(path);
        await expect(page.locator('.bone')).toHaveCount(0);
        await fits(page, path);
      }
      await page.goto('/catalogue/new');
      await page.locator('form button[type=submit]').click();
      await expect(page.locator('.error').first()).toBeVisible();
      await fits(page, 'product form with mistakes');
      await page.goto(`/catalogue/${product.id}`);
      await page.locator('.button.danger').last().click();
      await fits(page, 'the question before deleting');
      await signIn(context, (await givenAccount({ role: 'admin' })).id);
      for (const path of [`/admin/requests/${firm.id}`, `/admin/firms/${firm.id}/catalogue`]) {
        await page.goto(path);
        await fits(page, path);
      }
    });

    test(`[003-AC1] [003-AC23] the shop's pages fit, also with names of 100 characters, ${lang}`, async ({ page, context }) => {
      const name = LONG.slice(0, 100);
      const firm = await givenAccount({ lang, role: 'firm', name });
      const most = { name, code: 'W'.repeat(50), description: LONG, boxPrice: 99_999_999, piecesPerBox: 10_000, piecePrice: 99_999_999, discountPrice: 99_999_998, discountUntil: '2099-09-30' };
      const product = await givenProduct(firm.id, most);
      const gone = await givenProduct(firm.id, { ...most, code: null, hidden: true });
      const shop = await givenAccount({ lang });
      await givenLine(shop.id, firm.id, product, { unit: 'box', quantity: 10_000, seenPrice: 99_999_997, seenPieces: 9_999 });
      await givenLine(shop.id, firm.id, product, { quantity: 10_000, seenPrice: 99_999_999 });
      await givenLine(shop.id, firm.id, gone);
      await signIn(context, shop.id);
      for (const path of [`/firms?q=${encodeURIComponent(name)}`, '/firms?q=zzz', `/firms/${firm.id}`, `/firms/${firm.id}?q=zzz`, `/firms/${firm.id}/${product.id}`, '/basket', `/basket/${firm.id}`]) {
        await page.goto(path);
        await expect(page.locator('.bone')).toHaveCount(0);
        await fits(page, path);
      }
      await page.goto(`/firms/${firm.id}/${product.id}`);
      await page.locator('form.card button[type=submit]').click();
      await expect(page.locator('.error').first()).toBeVisible();
      await fits(page, 'a product without a unit');
    });

    test(`[004-AC14] [004-AC19] [004-AC45] orders, notifications and blocking fit, also with names of 100 characters, ${lang}`, async ({ page, context }) => {
      const name = LONG.slice(0, 100);
      const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
      const firm = await givenAccount({ lang, role: 'firm', name });
      const shop = await givenAccount({ lang, name, address: LONG });
      await givenCard(firm.id);
      const product = { ...(await givenProduct(firm.id, { name })), code: 'W'.repeat(50), unit: 'box' as const, piecesPerBox: 10_000, quantity: 10_000, price: 99_999_999 };
      const fresh = await givenOrder(shop.id, firm.id, [product, { ...product, unit: 'piece', piecesPerBox: null }], { payment: 'credit' });
      const taken = await givenOrder(shop.id, firm.id, [product], { status: 'accepted', acceptedOn: day(-3), deliveryDay: day(-1) });
      const open = await givenOrder(shop.id, firm.id, [product], { status: 'accepted', acceptedOn: day(0), deliveryDay: day(1) });
      const back = await givenOrder(shop.id, firm.id, [product], { status: 'returned', returnReason: 'Ш'.repeat(500) });
      for (let k = 0; k < 100; k += 1) await givenNotice(shop.id, back.id, 'P66', { reason: 'Ш'.repeat(500), minutesAgo: k });
      await givenNotice(firm.id, fresh.id, 'P61');
      await givenLine(shop.id, firm.id, product, { quantity: 10_000 });
      const look = async (paths: string[]) => {
        for (const path of paths) {
          await page.goto(path);
          await expect(page.locator('.bone')).toHaveCount(0);
          await fits(page, path);
        }
      };
      const press = async (id: string, nth: number, question: string) => {
        await page.goto(`/orders/${id}`);
        await page.locator('.card.no-print .button.danger, .card.no-print .button.plain').nth(nth).click();
        await fits(page, question);
      };
      await signIn(context, shop.id);
      await page.goto('/orders');
      await expect(page.locator('.unread-count:visible')).toHaveText('99+');
      await fits(page, 'the bell with 99+');
      await look(['/notices', '/orders', `/orders/${fresh.id}?sent=1`, `/orders/${back.id}?moved=1`, `/orders/${fresh.id}/change`, `/basket/${firm.id}`]);
      await press(taken.id, 0, 'the question before cancelling');
      await signIn(context, firm.id);
      await look(['/notices', '/orders', `/orders/${fresh.id}`, `/orders/${taken.id}`, `/orders/${back.id}`, '/profile']);
      await press(open.id, 0, 'another day');
      await press(open.id, 1, 'the question before returning');
      const shut = await givenAccount({ lang, name, status: 'blocked', blockReason: 'Ш'.repeat(500) });
      await signIn(context, shut.id);
      await look(['/orders', '/profile', '/blocked']);
      await signIn(context, (await givenAccount({ role: 'admin' })).id);
      await look(['/admin/requests?status=blocked', `/admin/requests/${shut.id}`, `/admin/requests/${firm.id}`]);
      await page.locator('.button.danger').click();
      await page.locator('.button.danger').click();
      await expect(page.locator('.error')).toBeVisible();
      await fits(page, 'blocking without a reason');
    });

    /** Names of 100 characters, the largest sums, and a comment and a reason of 500 signs without a space. */
    async function returns() {
      const name = LONG.slice(0, 100);
      const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
      const firm = await givenAccount({ lang, role: 'firm', name });
      const shop = await givenAccount({ lang, name, address: LONG });
      const box = { ...(await givenProduct(firm.id, { name })), code: 'W'.repeat(50), unit: 'box' as const, piecesPerBox: 10_000, quantity: 10_000, price: 99_999_999 };
      const order = (status: 'accepted' | 'claimed' | 'done') => givenOrder(shop.id, firm.id, [box, { ...box, unit: 'piece', piecesPerBox: null }], { status, acceptedOn: day(0), deliveryDay: day(1) });
      const claim = { comment: 'Ш'.repeat(500), lines: [{ place: 0, quantity: 9_999, reason: 'wrong' as const }, { place: 1, quantity: 10_000, reason: 'short' as const }] };
      const open = await order('accepted');
      const waiting = await order('claimed');
      const refused = await order('accepted');
      const late = await order('claimed');
      const done = await order('done');
      await givenConfirmed(open.id, 'firm');
      await givenClaim(waiting.id, { ...claim, answerBy: day(3) });
      await givenClaim(refused.id, { ...claim, state: 'rejected', answerBy: day(3), answerReason: 'Ш'.repeat(500) });
      for (const side of ['firm', 'shop'] as const) await givenConfirmed(refused.id, side);
      await givenClaim(late.id, { ...claim, answerBy: day(-1) });
      await givenClaim(done.id, { ...claim, state: 'accepted', answerBy: day(3) });
      for (const code of ['P80', 'P83']) await givenNotice(shop.id, open.id, code);
      await givenNotice(shop.id, refused.id, 'P84', { reason: 'Ш'.repeat(500) });
      await givenNotice(firm.id, open.id, 'P81');
      await givenNotice(firm.id, waiting.id, 'P82', { day: day(3) });
      return { firm, shop, open, waiting, pages: ['/notices', '/orders', ...[open, waiting, refused, late, done].map(({ id }) => `/orders/${id}`)] };
    }
    const look = async (page: Page, paths: string[]) => {
      for (const path of paths) {
        await page.goto(path);
        await expect(page.locator('.bone')).toHaveCount(0);
        await fits(page, path);
      }
    };
    /** The one large button of the page's own card. */
    const press = (page: Page, kind: 'primary' | 'danger') => page.locator(`.card .button.${kind}`).click();

    test(`[005-AC2] [005-AC13] [005-AC14] [005-AC19] the shop's pages of delivery and return fit, also with names of 100 characters, ${lang}`, async ({ page, context }) => {
      const { shop, open, pages } = await returns();
      await signIn(context, shop.id);
      await look(page, [...pages, `/orders/${open.id}/return`]);
      await press(page, 'primary');
      await expect(page.locator('.error')).toBeVisible();
      await fits(page, 'nothing chosen');
      for (const box of await page.getByRole('checkbox').all()) await box.check();
      await press(page, 'primary');
      await expect(page.locator('.error')).toBeVisible();
      await fits(page, 'no reason');
      for (const line of await page.locator('.claim-line').all()) await line.locator('.choice').first().click();
      await press(page, 'primary');
      await expect(page.locator('.error')).toBeVisible();
      await fits(page, 'no quantity');
      for (const line of await page.locator('.claim-line').all()) await line.locator('.stepper input').fill('10000');
      await page.locator('textarea').fill('Ш'.repeat(501));
      await press(page, 'primary');
      await expect(page.locator('.button.danger')).toBeVisible();
      await fits(page, 'the question before sending');
      await press(page, 'danger');
      await expect(page.locator('.error')).toBeVisible();
      await fits(page, 'a comment that is too long');
      await page.goto(`/orders/${open.id}`);
      await press(page, 'primary');
      await expect(page.locator('.note.bad')).toBeVisible();
      await fits(page, 'the question before confirming');
    });

    test(`[005-AC1] [005-AC20] [005-AC22] [005-AC24] the firm's pages of delivery and return fit, also with names of 100 characters, ${lang}`, async ({ page, context }) => {
      const { firm, waiting, pages } = await returns();
      await signIn(context, firm.id);
      await look(page, pages);
      await page.goto(`/orders/${waiting.id}`);
      await press(page, 'primary');
      await expect(page.locator('.note.bad')).toBeVisible();
      await fits(page, 'the question before accepting');
      await page.goto(`/orders/${waiting.id}`);
      await press(page, 'danger');
      await page.locator('textarea').fill('Ш'.repeat(501));
      await press(page, 'danger');
      await expect(page.locator('.error')).toBeVisible();
      await fits(page, 'a reason that is too long');
    });
  });
}
