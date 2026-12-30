import { expect, test, type Page } from '@playwright/test';
import { givenAccount, givenFile, givenSignedIn } from './fixtures.js';
import { fakeTiles, marker, shot } from './helpers.js';

const row = (page: Page, name: string) => page.locator('.request').filter({ hasText: name });
const both = async (page: Page, ac: string) => {
  await shot(page, ac);
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, ac, '-computer');
};
test.beforeEach(async ({ page, context }) => {
  await fakeTiles(page);
  await givenSignedIn(context, { role: 'admin' });
});

test('[001-AC26] waiting requests with category, name, number and date, oldest first', async ({ page }) => {
  // 23:30 in London is already the next day in Dushanbe.
  const old = await givenAccount({ status: 'pending', role: 'firm', name: 'Шириниҳои Ҳисор', phone: '918451007', submittedAt: new Date('2020-01-02T19:30:00Z') });
  await givenAccount({ status: 'pending', name: 'Мини-маркети Ҷӯра', submittedAt: new Date('2020-01-04T04:05:00Z') });
  await page.goto('/admin/requests');
  await expect(row(page, old.name)).toContainText('Фирма');
  await expect(row(page, old.name)).toContainText('+992 91 845 10 07');
  await expect(row(page, old.name)).toContainText('3 январ 2020, 00:30');
  await expect(row(page, 'Мини-маркети Ҷӯра')).toContainText('Мағоза');
  const names = await page.locator('.request .title').allTextContents();
  expect(names.indexOf(old.name)).toBeLessThan(names.indexOf('Мини-маркети Ҷӯра'));
  await expect(page.locator('.status.pending')).toHaveAttribute('aria-current', 'page');
  await both(page, '001-AC26');
});

test('[001-AC27] approved and rejected lists, the rejected with the reason', async ({ page }) => {
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд', size: 'large' });
  const rejected = await givenAccount({ status: 'rejected', name: 'Дӯкони Сино', reason: 'Сурати патент хонда намешавад' });
  await page.goto('/admin/requests');
  await page.getByRole('link', { name: /^Иҷозатдор/ }).click();
  await expect(row(page, firm.name)).toContainText('Калон');
  await expect(row(page, rejected.name)).toHaveCount(0);
  await both(page, '001-AC27');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: /^Радшуда/ }).click();
  await expect(row(page, rejected.name)).toContainText('Сурати патент хонда намешавад');
  await expect(row(page, firm.name)).toHaveCount(0);
  await both(page, '001-AC27-rejected');
});

test('[001-AC26] the cards count the requests of each kind', async ({ page }) => {
  await givenAccount({ status: 'rejected', reason: 'x' });
  for (const status of ['pending', 'approved', 'rejected']) {
    await page.goto(`/admin/requests?status=${status}`);
    // Other tests add requests at the same time, but the page itself is drawn from one answer.
    expect(Number(await page.locator(`.status.${status} .count`).innerText())).toBe(await page.locator('.request').count());
  }
});

test('[001-AC29] shop request with all its data', async ({ page }) => {
  const shop = await givenAccount({ status: 'pending', name: 'Мағозаи «Баракат 29»', phone: '900112233' });
  const document = await givenFile(shop.id, 'document', 'патент.jpg');
  await givenFile(shop.id, 'photo', 'сурат.jpg');
  await page.goto('/admin/requests');
  await page.getByRole('link', { name: shop.name }).click();
  await expect(page.getByRole('heading', { name: shop.name })).toBeVisible();
  for (const shown of ['+992 90 011 22 33', 'Душанбе, кӯчаи Рӯдакӣ 84']) await expect(page.getByText(shown, { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'патент.jpg' })).toHaveAttribute('href', `/files/${document}`);
  await expect(marker(page)).toBeVisible();
  await expect.poll(() => page.locator('img.picture').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(500);
  await both(page, '001-AC29');
});

test('[001-AC30] firm request with the choice of size', async ({ page }) => {
  const firm = await givenAccount({ role: 'firm', status: 'pending', name: 'Фирмаи 30', phone: '900112234' });
  await page.goto(`/admin/requests/${firm.id}`);
  await expect(page.getByText('+992 90 011 22 34')).toBeVisible();
  for (const size of ['Хурд', 'Калон']) await expect(page.getByRole('radio', { name: size })).not.toBeChecked();
  await both(page, '001-AC30');
});
