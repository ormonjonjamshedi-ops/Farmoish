import { randomUUID } from 'node:crypto';
import { copyFile, mkdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { db, givenAccount, givenProduct, givenSignedIn } from './fixtures.js';
import { sees, shot } from './helpers.js';

const givenLogo = async (firmId: string) => {
  const stored = randomUUID();
  await mkdir('.local/e2e-files', { recursive: true });
  await copyFile('e2e/files/shop.jpg', `.local/e2e-files/${stored}`);
  const { rows } = await db.query<{ id: string }>(
    `insert into files (account_id, kind, mime, bytes, stored_name, small_name, original_name) values ($1,'logo','image/webp',10,$2,$2,'logo.webp') returning id`, [firmId, stored]);
  return rows[0]!.id;
};

test('[002-AC30] the admin sees the logo of an approved firm and the way to its catalogue', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin', name: 'Админ' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Хатлон', size: 'large' });
  const logo = await givenLogo(firm.id);
  await page.goto(`/admin/requests/${firm.id}`);
  const main = page.getByRole('main');
  await expect(main.locator('img.picture')).toHaveAttribute('src', new RegExp(`/api/files/${logo}`));
  await expect.poll(() => main.locator('img.picture').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await shot(page, '002-AC30');
  await main.getByRole('link', { name: 'Каталог' }).click();
  await expect(page).toHaveURL(`/admin/firms/${firm.id}/catalogue`);
});

test('[002-AC30] without a logo only the way is shown; a firm not approved and a shop have neither', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin', name: 'Админ' });
  const firm = await givenAccount({ role: 'firm', name: 'Бе логотип' });
  await page.goto(`/admin/requests/${firm.id}`);
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Каталог' })).toBeVisible();
  await expect(main.locator('img')).toHaveCount(0);
  for (const other of [await givenAccount({ role: 'firm', status: 'pending', name: 'Дар навбат' }), await givenAccount({ name: 'Мағоза' })]) {
    await page.goto(`/admin/requests/${other.id}`);
    await expect(page.getByRole('heading', { name: other.name, level: 1 })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Каталог' })).toHaveCount(0);
  }
});

test('[002-AC31] the admin sees every product with all its data and can change nothing', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin', name: 'Админ' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Хатлон' });
  const until = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  await givenProduct(firm.id, { name: 'Орд', code: '4600', description: 'Навъи олӣ\nАз Суғд', boxPrice: 30000, piecesPerBox: 2, piecePrice: 16000, discountPrice: 27000, discountUntil: until, minutesAgo: 5 });
  await givenProduct(firm.id, { name: 'Равған', hidden: true });
  const other = await givenAccount({ role: 'firm' });
  await givenProduct(other.id, { name: 'Моли бегона' });
  await page.goto(`/admin/firms/${firm.id}/catalogue`);
  const main = page.getByRole('main');
  await expect(main.locator('.product .title')).toHaveText(['Равған', 'Орд']);
  const flour = main.locator('.product').filter({ hasText: 'Орд' }).last();
  for (const shown of ['300,00 сомонӣ', '270,00 сомонӣ', '2 штук', '160,00 сомонӣ', '4600', 'Навъи олӣ', 'Аз Суғд', 'Тахфиф то']) await expect(flour).toContainText(shown);
  await expect(main.locator('.product').first()).toContainText('Пинҳон');
  await expect(flour).not.toContainText('Пинҳон');
  // Nothing to press, type or follow on the products.
  await expect(main.locator('.products').locator('a, button, input, textarea')).toHaveCount(0);
  await expect(main.locator('form, input, textarea')).toHaveCount(0);
  await shot(page, '002-AC31');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '002-AC31', '-computer');
});

test('[002-AC32] a firm without products shows P14 to the admin', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin', name: 'Админ' });
  const firm = await givenAccount({ role: 'firm', name: 'Фирмаи нав' });
  await page.goto(`/admin/firms/${firm.id}/catalogue`);
  await sees(page, 'P14');
  await shot(page, '002-AC32');
});

test('[002-AC31] only the admin opens a firm’s catalogue this way', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  await givenProduct(firm.id, { name: 'Моли худӣ' });
  await page.goto(`/admin/firms/${firm.id}/catalogue`);
  await sees(page, 'P26');
  await expect(page.getByText('Моли худӣ')).toHaveCount(0);
});
