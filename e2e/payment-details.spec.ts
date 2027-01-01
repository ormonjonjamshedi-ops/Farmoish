import { expect, test, type Page } from '@playwright/test';
import { givenSignedIn } from './fixtures.js';
import { button, sees, shot } from './helpers.js';

const card = (page: Page) => page.getByLabel('Рақами карта');
const phone = (page: Page) => page.getByLabel('Рақами WhatsApp ё Telegram');
const save = async (page: Page) => {
  await button(page, 'Нигоҳ доштан').click();
};
const saved = (page: Page) => expect(page.getByText('Нигоҳ дошта шуд', { exact: true })).toBeVisible();

async function profile(page: Page) {
  await page.goto('/profile');
  await expect(button(page, 'Нигоҳ доштан')).toBeEnabled();
}

test('[004-AC1] a firm keeps its card and number, and clears them', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'firm', name: 'Орди Суғд' });
  await profile(page);
  await card(page).fill('1234 5678 9012 3456');
  await page.getByText('Telegram', { exact: true }).click();
  await phone(page).fill('900112233');
  await save(page);
  await saved(page);
  await page.reload();
  await expect(card(page)).toHaveValue('1234 5678 9012 3456');
  await expect(page.getByRole('radio', { name: 'Telegram' })).toBeChecked();
  await expect(phone(page)).toHaveValue('900112233');
  await shot(page, '004-AC1');
  await card(page).fill('');
  await save(page);
  await saved(page);
  await page.reload();
  await expect(card(page)).toHaveValue('');
  await expect(phone(page)).toHaveValue('900112233');
});

test('[004-AC2] a short card number is not kept', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'firm' });
  await profile(page);
  await card(page).fill('1234 5678');
  await save(page);
  await sees(page, 'P60');
  await shot(page, '004-AC2');
  await page.reload();
  await expect(card(page)).toHaveValue('');
});

test('[004-AC3] a short number, and a number without WhatsApp or Telegram', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'firm' });
  await profile(page);
  await phone(page).fill('900112233');
  await save(page);
  await sees(page, 'P10');
  await page.getByText('WhatsApp', { exact: true }).click();
  await phone(page).fill('9001');
  await save(page);
  await sees(page, 'P02');
  await shot(page, '004-AC3');
  await page.reload();
  await expect(phone(page)).toHaveValue('');
});

test('[004-AC1] a shop has no card of its own', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'shop' });
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Профил' })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});
