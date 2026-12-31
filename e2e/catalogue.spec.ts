import { expect, test, type Page } from '@playwright/test';
import { givenAccount, givenProduct, givenSignedIn } from './fixtures.js';
import { button, sees, shot, text } from './helpers.js';

const card = (page: Page, name: string) => page.locator('.product').filter({ hasText: name });
const both = async (page: Page, ac: string) => {
  await shot(page, ac);
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, ac, '-computer');
};
const search = async (page: Page, q: string) => {
  await page.getByRole('searchbox').fill(q);
  await button(page, 'Ҷустуҷӯ').click();
  // The answer is a new page: the next search waits for it.
  await expect(page).toHaveURL(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue');
};

test('[002-AC1] the firm sees its own products, newest first, a hidden one marked', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm', name: 'Орди Хатлон' });
  await givenProduct(firm.id, { name: 'Орд 50 кг', boxPrice: 30000, piecesPerBox: 2, piecePrice: null, code: '4600', minutesAgo: 10 });
  await givenProduct(firm.id, { name: 'Равғани офтобпараст', piecePrice: 1250, hidden: true });
  const other = await givenAccount({ role: 'firm' });
  await givenProduct(other.id, { name: 'Моли бегона' });
  await page.goto('/profile');
  await page.getByRole('link', { name: 'Каталог' }).click();
  await expect(page.locator('.product')).toHaveCount(2);
  await expect(page.locator('.product .title')).toHaveText(['Равғани офтобпараст', 'Орд 50 кг']);
  await expect(card(page, 'Равғани офтобпараст')).toContainText('Штук: 12,50 сомонӣ');
  await expect(card(page, 'Равғани офтобпараст')).toContainText('Пинҳон');
  await expect(card(page, 'Орд 50 кг')).toContainText('Коробка: 300,00 сомонӣ · 2 штук');
  await expect(card(page, 'Орд 50 кг')).not.toContainText('Пинҳон');
  await expect.poll(() => card(page, 'Орд 50 кг').locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('main')).not.toContainText('бегона');
  await both(page, '002-AC1');
});

test('[002-AC2] an empty catalogue shows P14 and the add button', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'firm' });
  await page.goto('/catalogue');
  await sees(page, 'P14');
  await expect(page.getByRole('link', { name: 'Илова кардани мол' })).toHaveAttribute('href', '/catalogue/new');
  await shot(page, '002-AC2');
});

test('[002-AC3] search by part of the name or the full code', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  await givenProduct(firm.id, { name: 'Равғани ҶУВОЗӢ', code: 'AB-1' });
  await givenProduct(firm.id, { name: 'Қанди сафед' });
  await page.goto('/catalogue');
  await search(page, 'ҷувоз');
  await expect(page.locator('.product .title')).toHaveText(['Равғани ҶУВОЗӢ']);
  await shot(page, '002-AC3');
  await search(page, 'AB-1');
  await expect(page.locator('.product .title')).toHaveText(['Равғани ҶУВОЗӢ']);
  await search(page, '');
  await expect(page.locator('.product')).toHaveCount(2);
});

test('[002-AC5] nothing found shows P31', async ({ page, context }) => {
  const firm = await givenSignedIn(context, { role: 'firm' });
  await givenProduct(firm.id);
  await page.goto('/catalogue');
  await search(page, 'чойник');
  await sees(page, 'P31');
  await expect(page.getByText(text('P14'))).toBeHidden();
  await shot(page, '002-AC5');
});
