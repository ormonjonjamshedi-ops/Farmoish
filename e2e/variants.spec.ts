import { expect, test } from '@playwright/test';

for (const variant of ['1', '2']) for (const screen of ['login', 'list']) for (const width of [390, 1440]) {
  test(`variant ${variant} ${screen} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.goto(`/variants/${variant}/${screen}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `.local/variants/${variant}-${screen}-${width}.png` });
  });
}
