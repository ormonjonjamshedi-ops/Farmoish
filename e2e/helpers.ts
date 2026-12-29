import type { Page } from '@playwright/test';

export const EVIDENCE = 'changes/001-registration-approval/evidence';

export const shot = (page: Page, ac: string, name = '') =>
  page.screenshot({ path: `${EVIDENCE}/${ac}${name}.png`, fullPage: true });
