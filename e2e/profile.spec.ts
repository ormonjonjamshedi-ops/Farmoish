import { expect, test } from '@playwright/test';
import { givenAccount, givenFile, givenSignedIn } from './fixtures.js';
import { button, fakeTiles, marker, sees, shot, text } from './helpers.js';

test('[001-AC48] shop profile', async ({ page, context }) => {
  await fakeTiles(page);
  const other = await givenAccount({ name: 'Мағозаи дигар' });
  await givenFile(other.id, 'document', 'бегона.jpg');
  const shop = await givenSignedIn(context, { phone: '935551122', name: 'Мағозаи «Сомон»', address: 'Хуҷанд, кӯчаи Ленин 5' });
  const document = await givenFile(shop.id, 'document', 'патент.jpg');
  await givenFile(shop.id, 'photo', 'сурат.jpg');
  await page.goto('/profile');
  const main = page.getByRole('main');
  for (const shown of ['Мағозаи «Сомон»', '+992 93 555 11 22', 'Хуҷанд, кӯчаи Ленин 5']) await expect(main.getByText(shown, { exact: true }).first()).toBeVisible();
  await expect(main.getByRole('link', { name: 'патент.jpg' })).toHaveAttribute('href', `/files/${document}`);
  await expect(marker(page)).toBeVisible();
  await expect.poll(() => page.locator('img.picture').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(500);
  await expect(main).not.toContainText(/Мағозаи дигар|бегона/);
  await shot(page, '001-AC48');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '001-AC48', '-computer');
});

test('[001-AC49] firm profile', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'firm', phone: '935551133', name: 'Орди Суғд', size: 'large' });
  await page.goto('/profile');
  const main = page.getByRole('main');
  await expect(main.getByText('Орди Суғд', { exact: true })).toBeVisible();
  await expect(main.getByText('+992 93 555 11 33', { exact: true })).toBeVisible();
  // The size is the admin's own note about the firm.
  await expect(main).not.toContainText('Калон');
  await shot(page, '001-AC49');
});

test('[001-AC66] a photo that does not load shows P28 and loads after «Аз нав»', async ({ page, context }) => {
  await fakeTiles(page);
  const shop = await givenSignedIn(context);
  const photo = await givenFile(shop.id, 'photo');
  await page.route(`**/api/files/${photo}*`, (route) => route.fulfill({ status: 500 }));
  await page.goto('/profile');
  await sees(page, 'P28');
  await page.unroute(`**/api/files/${photo}*`);
  await button(page, 'Аз нав').click();
  await expect(page.getByText(text('P28'))).toBeHidden();
  await expect.poll(() => page.locator('img.picture').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(500);
});
