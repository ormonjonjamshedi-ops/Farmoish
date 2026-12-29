import { expect, type Page } from '@playwright/test';
import { messages, type Lang, type MessageKey } from '../src/contracts/messages.js';

export const EVIDENCE = 'changes/001-registration-approval/evidence';
export const shot = (page: Page, ac: string, name = '') =>
  page.screenshot({ path: `${EVIDENCE}/${ac}${name}.png`, fullPage: true });

export const text = (key: MessageKey, lang: Lang = 'tg'): string => messages[key][lang];
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const sees = (page: Page, key: MessageKey) => expect(page.getByText(text(key), { exact: true }).first()).toBeVisible();

/** From now on the API fails for this browser, until `repairApi`. */
export const breakApi = (page: Page) => page.context().addCookies([{ name: 'e2e_fail', value: '1', url: 'http://localhost:3100' }]);
export const repairApi = (page: Page) => page.context().clearCookies({ name: 'e2e_fail' });

export async function askCode(page: Page, category: 'Фирма' | 'Мағоза', phone: string) {
  await page.goto('/register');
  await page.getByRole('link', { name: category }).click();
  await page.getByLabel('Рақами телефон').fill(phone);
  await button(page, 'Фиристодани код').click();
}

export async function enterCode(page: Page, code: string) {
  await page.getByLabel('Коди SMS').fill(code);
  await button(page, 'Тасдиқ кардан').click();
}

/** From the first page of the registration to the open form. */
export async function openForm(page: Page, category: 'Фирма' | 'Мағоза', phone: string, codeOf: (phone: string) => Promise<string>) {
  await askCode(page, category, phone);
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  await enterCode(page, await codeOf(phone));
  await expect(page.getByLabel(category === 'Фирма' ? 'Номи фирма' : 'Номи мағоза')).toBeVisible();
}
