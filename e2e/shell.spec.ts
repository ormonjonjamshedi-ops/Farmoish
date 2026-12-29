import { expect, test } from '@playwright/test';
import { shot } from './helpers.js';

test.describe('a Russian browser', () => {
  test.use({ locale: 'ru-RU' });
  test('[001-AC1] Russian browser gets Russian', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.getByRole('link', { name: 'Войти' })).toBeVisible();
    await shot(page, '001-AC1');
  });
});

test.describe('another browser language', () => {
  test.use({ locale: 'en-US' });

  test('[001-AC2] other browser languages get Tajik', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'tg');
    await expect(page.getByRole('link', { name: 'Даромадан' })).toBeVisible();
    await shot(page, '001-AC2');
  });

  test('[001-AC3] switch changes all texts and is remembered', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Русский' }).click();
    await expect(page.getByRole('link', { name: 'Регистрация' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Даромадан');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await shot(page, '001-AC3');
  });

  test('[001-AC55] first page shows only the two actions', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('main').getByRole('link')).toHaveText(['Даромадан', 'Бақайдгирӣ']);
    await expect(page.getByRole('main')).not.toContainText(/сомонӣ|нарх|\+992/);
    await shot(page, '001-AC55');
  });
});
