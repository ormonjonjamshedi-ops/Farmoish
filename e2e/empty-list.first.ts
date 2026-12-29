import { expect, test } from '@playwright/test';
import { givenSignedIn } from './fixtures.js';
import { sees, shot } from './helpers.js';

// Runs before every other browser test, while the fresh database has no request at all.
test('[001-AC28] P14 is shown for each empty list', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'admin' });
  for (const status of ['pending', 'approved', 'rejected']) {
    await page.goto(`/admin/requests?status=${status}`);
    await sees(page, 'P14');
    await expect(page.locator('.request')).toHaveCount(0);
  }
  await shot(page, '001-AC28');
});
