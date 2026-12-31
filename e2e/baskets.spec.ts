import { expect, test } from '@playwright/test';
import { givenAccount, givenLine, givenProduct, givenSignedIn } from './fixtures.js';
import { button, login, sees, shot } from './helpers.js';

const OWN = 'Пароли-ман-1';

test('[003-AC21] one basket per firm with its name, the number of lines and the sum', async ({ page, context }) => {
  const shop = await givenSignedIn(context);
  const first = await givenAccount({ role: 'firm', name: 'Орди Ҳисор' });
  const second = await givenAccount({ role: 'firm', name: 'Чойи Суғд' });
  await givenLine(shop.id, first.id, await givenProduct(first.id, { piecePrice: 1250 }), { quantity: 2 });
  await givenLine(shop.id, first.id, await givenProduct(first.id, { hidden: true }), { quantity: 9 });
  await givenLine(shop.id, second.id, await givenProduct(second.id, { piecePrice: 300 }));
  await page.goto('/firms');
  await page.getByRole('link', { name: 'Корзина' }).click();
  await expect(page).toHaveURL('/basket');
  await expect(page.locator('.product')).toHaveCount(2);
  const hisor = page.locator('.product', { hasText: 'Орди Ҳисор' });
  await expect(hisor).toContainText('Сатрҳо: 2');
  await expect(hisor).toContainText('25,00 сомонӣ');
  await expect(page.locator('.product', { hasText: 'Чойи Суғд' })).toContainText('3,00 сомонӣ');
  await shot(page, '003-AC21');
  await page.getByRole('link', { name: 'Чойи Суғд' }).click();
  await expect(page).toHaveURL(`/basket/${second.id}`);
});

test('[003-AC22] without any line the baskets show P14', async ({ page, context }) => {
  await givenSignedIn(context);
  await page.goto('/basket');
  await sees(page, 'P14');
  await expect(page.locator('.product')).toHaveCount(0);
  await shot(page, '003-AC22');
});

test('[003-AC30] the baskets are the same after signing in again on another device', async ({ page, browser }) => {
  const shop = await givenAccount({ password: OWN });
  const firm = await givenAccount({ role: 'firm', name: 'Фирмаи доимӣ' });
  await givenLine(shop.id, firm.id, await givenProduct(firm.id, { name: 'Чойи сабз' }), { quantity: 7 });
  await login(page, shop.phone, OWN);
  await expect(page).toHaveURL('/firms');
  await page.goto('/basket');
  await expect(page.locator('.product', { hasText: 'Фирмаи доимӣ' })).toBeVisible();
  await button(page, 'Баромадан').click();
  await expect(page).toHaveURL('/login');
  const other = await (await browser.newContext({ locale: 'tg', viewport: { width: 1440, height: 900 } })).newPage();
  await login(other, shop.phone, OWN);
  await expect(other).toHaveURL('/firms');
  await other.goto('/basket');
  await other.getByRole('link', { name: 'Фирмаи доимӣ' }).click();
  await expect(other.locator('.line', { hasText: 'Чойи сабз' }).getByLabel('Миқдор')).toHaveValue('7');
  await shot(other, '003-AC30');
  await other.context().close();
});
