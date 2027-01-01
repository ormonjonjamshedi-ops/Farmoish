import { expect, test } from '@playwright/test';
import { givenSignedIn } from './fixtures.js';
import { sees, shot } from './helpers.js';

// Runs before every other browser test, while the fresh database has no request at all.
// One after the other: the shop of the second test would fill the admin's list of the first.
test.describe.configure({ mode: 'serial' });

test('[001-AC28] P14 is shown for each empty list', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin' });
  for (const status of ['pending', 'approved', 'rejected']) {
    await page.goto(`/admin/requests?status=${status}`);
    await sees(page, 'P14');
    await expect(page.locator('.request')).toHaveCount(0);
  }
  await shot(page, '001-AC28');
});

test('[004-AC56] P14 when nobody is blocked', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin' });
  await page.goto('/admin/requests');
  await page.getByRole('link', { name: /^Маҳкам/ }).click();
  await expect(page).toHaveURL(/status=blocked/);
  await sees(page, 'P14');
  await expect(page.locator('.request')).toHaveCount(0);
  await shot(page, '004-AC56', '-empty');
});

test('[003-AC4] without any approved firm a shop sees P14', async ({ page, context }) => {
  await givenSignedIn(context);
  await page.goto('/firms');
  await sees(page, 'P14');
  await expect(page.locator('.product')).toHaveCount(0);
  await shot(page, '003-AC4');
});
