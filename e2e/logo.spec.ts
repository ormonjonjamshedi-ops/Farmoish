import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { givenAccount, givenSignedIn, newPhone, signIn } from './fixtures.js';
import { askCode, fakeTiles, sees, shot } from './helpers.js';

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

const stored = (name: string) => readFileSync(`src/web/public/${name}`, 'utf8').replace(/\r\n/g, '\n');
const cacheName = () => `offline-${createHash('sha256').update(stored('offline.html')).digest('hex').slice(0, 8)}`;
const DRAWING = outlines(final('horizontal-color.svg').toString());

/** The stored page shows the whole drawing, letters included, and it fits the screen. */
async function seesStoredLogo(page: Page) {
  const logo = page.getByRole('img', { name: 'Farmoish' });
  await expect(logo).toBeVisible();
  expect(await logo.locator('path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))).toEqual(DRAWING);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

/** A site of its own, which can be switched off or given other files. */
async function smallSite(files: () => Record<string, string>) {
  const server = createServer((request, response) => {
    const body = files()[request.url!];
    const type = request.url!.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8';
    response.writeHead(body === undefined ? 404 : 200, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
  });
  await new Promise<void>((done) => server.listen(0, 'localhost', done));
  return {
    address: `http://localhost:${(server.address() as AddressInfo).port}/`,
    stop: () => new Promise<void>((done) => { server.close(() => done()); server.closeAllConnections(); }),
  };
}
const START = "<!doctype html><title>x</title><script>navigator.serviceWorker.register('/sw.js')</script>";
const now = () => ({ '/': START, '/sw.js': stored('sw.js'), '/offline.html': stored('offline.html') });
const ready = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
const caches = (page: Page) => page.evaluate(() => window.caches.keys());

test.describe('the stored page', () => {
  test.use({ serviceWorkers: 'allow' });

  test('[009-AC8] logo on the page opened without internet', async ({ page, context }) => {
    await page.goto('/');
    await ready(page);
    await page.reload();
    await context.setOffline(true);
    await page.goto('/register').catch(() => undefined);
    await sees(page, 'P27');
    await seesStoredLogo(page);
    await shot(page, '009-AC8');
  });

  test('[009-AC10] logo on the stored page when the site does not answer', async ({ page }) => {
    const site = await smallSite(now);
    await page.goto(site.address);
    await ready(page);
    await site.stop();
    await page.goto(site.address);
    await sees(page, 'P28');
    await seesStoredLogo(page);
    await shot(page, '009-AC10');
  });

  test('[009-AC9] an old stored page is replaced on the next visit', async ({ page }) => {
    let files: Record<string, string> = {
      '/': START,
      '/sw.js': stored('sw.js').replace(/const CACHE = '[^']*';/, "const CACHE = 'offline-1';"),
      '/offline.html': '<!doctype html><h1>old</h1>',
    };
    const site = await smallSite(() => files);
    await page.goto(site.address);
    await ready(page);
    await expect.poll(() => caches(page)).toEqual(['offline-1']);
    files = now();
    await page.reload();
    await expect.poll(() => caches(page)).toEqual([cacheName()]);
    await site.stop();
    await page.goto(site.address);
    await seesStoredLogo(page);
  });
});

test('[009-AC9] the cache name follows the page', () => {
  expect(stored('sw.js')).toContain(`const CACHE = '${cacheName()}';`);
});
