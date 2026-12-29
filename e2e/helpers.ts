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
