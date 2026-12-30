import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { givenAccount, givenSignedIn, newPhone, signIn } from './fixtures.js';
import { askCode, fakeTiles, shot } from './helpers.js';

const final = (name: string) => readFileSync(`design/logo/final/${name}`);
/** The outlines of a drawing, which tell one drawing from another. */
const outlines = (svg: string) => [...svg.matchAll(/ d="([^"]+)"/g)].map((found) => found[1]!);
const MARK = outlines(final('icon-color.svg').toString());
const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1440, height: 900 };

/** One logo is seen, and it is the final drawing with the name. */
async function seesLogo(page: Page) {
  const logo = page.locator('.logo:visible');
  await expect(logo).toHaveCount(1);
  await expect(logo).toHaveText('Farmoish');
  expect(await logo.locator('path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))).toEqual(MARK);
}

test('[009-AC1] logo above every page without a menu', async ({ page, context }) => {
  for (const size of [PHONE, COMPUTER]) {
    await page.setViewportSize(size);
    for (const path of ['/login', '/register', '/register/firm', '/register/shop', '/forgot', '/no-access', '/failed']) {
      await page.goto(path);
      await seesLogo(page);
    }
  }
  await page.setViewportSize(PHONE);
  await page.goto('/login');
  await shot(page, '009-AC1');
  await page.getByRole('button', { name: 'Русский' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await seesLogo(page);
  await context.clearCookies(); // back to Tajik
  await askCode(page, 'Мағоза', newPhone());
  await expect(page.locator('.code')).toBeVisible();
  await seesLogo(page);
  const own = await givenAccount({ password: 'Az7kQ2mNpR', temporary: true });
  await signIn(context, own.id);
  await page.goto('/password');
  await seesLogo(page);
});

test('[009-AC3] first page on a computer shows the logo', async ({ page }) => {
  await page.setViewportSize(COMPUTER);
  await page.goto('/');
  await seesLogo(page);
  await shot(page, '009-AC3');
});

test('[009-AC4] logo above the pages of an account on a phone', async ({ page, context }) => {
  await fakeTiles(page);
  await givenSignedIn(context);
  await page.goto('/profile');
  await seesLogo(page);
  await shot(page, '009-AC4');
});

test('[009-AC5] mark above the menu on a computer', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin' });
  await page.setViewportSize(COMPUTER);
  await page.goto('/admin/requests');
  // While the page arrives, its hidden copy stands beside the loading frame.
  const mark = page.locator('.nav .mark:visible');
  await expect(mark).toHaveCount(1);
  expect(await mark.locator('path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))).toEqual(MARK);
  await expect(page.locator('.logo:visible')).toHaveCount(0);
  const menu = await page.locator('.nav a:visible').first().boundingBox();
  expect((await mark.boundingBox())!.y).toBeLessThan(menu!.y);
  await shot(page, '009-AC5');
});

test('[009-AC6] browser tab icon is the final drawing', async ({ page, request }) => {
  await page.goto('/login');
  const links = await page.locator('link[rel="icon"]').evaluateAll((found) => found.map((link) => link.getAttribute('href')!));
  const served = await Promise.all(links.map(async (href) => (await (await request.get(href)).body()).toString('base64')));
  expect(served.sort()).toEqual([final('favicon.ico'), final('favicon.svg')].map((file) => file.toString('base64')).sort());
});

test('[009-AC2] first page on a phone shows the logo once above the buttons', async ({ page }) => {
  await page.goto('/');
  await seesLogo(page);
  const logo = (await page.locator('.logo:visible').boundingBox())!;
  const button = (await page.getByRole('link', { name: 'Даромадан' }).boundingBox())!;
  expect(logo.y + logo.height).toBeLessThanOrEqual(button.y);
  await expect(page.getByRole('heading', { level: 1 }).locator('.logo')).toBeVisible();
  await shot(page, '009-AC2');
});

test('[009-AC7] phones get the icon and the name', async ({ page, request }) => {
  await page.goto('/');
  const served = async (href: string) => (await (await request.get(href)).body()).toString('base64');
  const picture = final('app-icon.png').toString('base64');
  // iPhone.
  expect(await served((await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'))!)).toBe(picture);
  // Android.
  const manifest = await (await request.get((await page.locator('link[rel="manifest"]').getAttribute('href'))!)).json();
  expect(manifest).toMatchObject({ name: 'Farmoish', short_name: 'Farmoish', start_url: '/', display: 'browser' });
  expect(manifest.icons).toEqual([expect.objectContaining({ sizes: '512x512', type: 'image/png', purpose: 'any maskable' })]);
  expect(await served(manifest.icons[0].src)).toBe(picture);
});
