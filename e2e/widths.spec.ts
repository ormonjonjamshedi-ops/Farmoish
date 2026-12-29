import { expect, test, type Page } from '@playwright/test';
import { givenAccount, givenFile, lastCode, newPhone, signIn } from './fixtures.js';
import { fakeTiles } from './helpers.js';

const LONG = 'Ҷамъиятидорииномаҳдуд'.repeat(9);
const WIDTHS = [390, 768, 900, 1200, 1440];

/** No screen scrolls sideways, and no text or button sticks out of its own box. */
async function fits(page: Page, name: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    const out = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth - window.innerWidth;
      const sticking = [...document.querySelectorAll('.button, .tag, .status .name, .lang button, h1, h2, dd, .title, .content, .card, .board')]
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
  });
}
