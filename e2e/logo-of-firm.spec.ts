import { expect, test, type Page } from '@playwright/test';
import { db, givenSignedIn } from './fixtures.js';
import { breakApi, button, repairApi, sees, shot, text } from './helpers.js';

const picture = (page: Page) => page.locator('img.picture');
const pick = (page: Page, file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]) => page.getByLabel('Логотип', { exact: true }).setInputFiles(file);
const logoOf = async (firmId: string) => (await db.query<{ id: string }>(`select id from files where account_id = $1 and kind = 'logo'`, [firmId])).rows.map((row) => row.id);
const loaded = (page: Page) => expect.poll(() => picture(page).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

test('[002-AC28] a firm puts a logo in its profile and a new one takes its place', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm', name: 'Орди Хатлон' });
  await page.goto('/profile');
  await expect(picture(page)).toHaveCount(0);
  await pick(page, 'e2e/files/shop.jpg');
  await expect(picture(page)).toBeVisible();
  await loaded(page);
  const [first] = await logoOf(firm.id);
  await expect(picture(page)).toHaveAttribute('src', `/api/files/${first}`);

  await pick(page, 'e2e/files/shop.jpg');
  await expect(picture(page)).not.toHaveAttribute('src', `/api/files/${first}`);
  await loaded(page);
  const now = await logoOf(firm.id);
  expect(now).toHaveLength(1);
  await expect(picture(page)).toHaveAttribute('src', `/api/files/${now[0]}`);
  await shot(page, '002-AC28');
  await page.reload();
  await expect(picture(page)).toHaveAttribute('src', `/api/files/${now[0]}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '002-AC28', '-computer');
});

test('[002-AC29] a wrong file shows P12 and the earlier logo stays', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  await page.goto('/profile');
  await pick(page, 'e2e/files/shop.jpg');
  await expect(picture(page)).toBeVisible();
  const before = await logoOf(firm.id);
  const wrong = [
    { name: 'logo.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') },
    { name: 'big.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
    // Only its name says JPG: the server finds out.
    { name: 'logo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') },
  ];
  for (const file of wrong) {
    await pick(page, file);
    await sees(page, 'P12');
    await expect(picture(page)).toHaveAttribute('src', `/api/files/${before[0]}`);
    if (file === wrong[0]) await shot(page, '002-AC29');
    await page.reload();
    await expect(page.getByText(text('P12'))).toBeHidden();
  }
  expect(await logoOf(firm.id)).toEqual(before);
});

test('[002-AC28] a logo that could not be sent is sent again with «Аз нав»', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  await page.goto('/profile');
  await breakApi(page);
  await pick(page, 'e2e/files/shop.jpg');
  await sees(page, 'P28');
  await repairApi(page);
  await button(page, 'Аз нав').click();
  await expect(picture(page)).toBeVisible();
  await expect(page.getByText(text('P28'))).toBeHidden();
  expect(await logoOf(firm.id)).toHaveLength(1);
});

test('[002-AC28] a shop has no place for a logo', async ({ page, context }) => {
  const shop = await givenSignedIn(context);
  await page.goto('/profile');
  await expect(page.getByRole('main').getByText(shop.name, { exact: true })).toBeVisible();
  await expect(page.getByLabel('Логотип')).toHaveCount(0);
});

