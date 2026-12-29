import { expect, test } from '@playwright/test';
import { givenAccount, givenFile, givenSignedIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

test('[001-AC56] P26 for a page and a file link', async ({ page }) => {
  const shop = await givenAccount({ name: 'Мағозаи пинҳон' });
  const file = await givenFile(shop.id, 'document');
  for (const path of ['/profile', '/admin/requests', `/admin/requests/${shop.id}`, '/admin/firms/new', `/files/${file}`, '/nothing-here']) {
    await page.goto(path);
    await sees(page, 'P26');
    await expect(page.getByRole('link', { name: 'Даромадан' }), path).toHaveAttribute('href', '/login');
    await expect(page.locator('body'), path).not.toContainText('Мағозаи пинҳон');
  }
  await shot(page, '001-AC56');
});

test('[001-AC57] a firm sees no admin page and no file of a shop', async ({ page, context }) => {
  const shop = await givenAccount({ name: 'Мағозаи пинҳон' });
  const file = await givenFile(shop.id, 'document');
  await givenSignedIn(context, { role: 'firm', name: 'Фирмаи ман' });
  for (const path of ['/admin/requests', `/admin/requests/${shop.id}`, '/admin/firms/new', `/files/${file}`]) {
    await page.goto(path);
    await sees(page, 'P26');
    await expect(page.locator('body'), path).not.toContainText('Мағозаи пинҳон');
  }
  await shot(page, '001-AC57');
});

test('[001-AC57] the owning shop opens its own file', async ({ page, context }) => {
  const shop = await givenSignedIn(context);
  const response = await page.goto(`/files/${await givenFile(shop.id, 'document')}`);
  expect(response!.status()).toBe(200);
  expect(response!.headers()).toMatchObject({ 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' });
});

test.describe('without internet', () => {
  test.use({ serviceWorkers: 'allow' });

  test('[001-AC59] the message is shown and links do not leave the page', async ({ page, context }) => {
    await page.goto('/');
    await context.setOffline(true);
    await sees(page, 'P27');
    await page.getByRole('link', { name: 'Даромадан' }).click();
    await expect(page).toHaveURL('/');
    await shot(page, '001-AC59');
    await context.setOffline(false);
    await expect(page.getByText(text('P27'))).toBeHidden();
  });

  test('[001-AC59] a page opened offline shows the message', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await context.setOffline(true);
    await page.goto('/register').catch(() => undefined);
    await sees(page, 'P27');
    await shot(page, '001-AC59', '-opened');
  });
});

test('[001-AC66] a failed file link shows P28 and opens after «Аз нав»', async ({ page, context }) => {
  const shop = await givenSignedIn(context);
  const file = await givenFile(shop.id, 'document');
  await page.goto('/');
  await breakApi(page);
  await page.goto(`/files/${file}`);
  await sees(page, 'P28');
  await shot(page, '001-AC66');
  await repairApi(page);
  await page.getByRole('link', { name: 'Аз нав' }).click();
  await expect(page).toHaveURL(`/files/${file}`);
});

test('[001-AC66] a failed page shows P28 and opens after «Аз нав»', async ({ page, context }) => {
  await givenSignedIn(context, { name: 'Мағозаи Сомон' });
  await breakApi(page);
  await page.goto('/profile');
  await sees(page, 'P28');
  await shot(page, '001-AC66', '-page');
  await repairApi(page);
  await button(page, 'Аз нав').click();
  await expect(page.getByText('Мағозаи Сомон').first()).toBeVisible();
});
