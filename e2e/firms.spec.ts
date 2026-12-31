import { expect, test } from '@playwright/test';
import { db, givenAccount, givenLogo, givenSignedIn, lastCode, newPhone } from './fixtures.js';
import { button, enterCode, login, sees, setPassword, shot } from './helpers.js';

const OWN = 'Пароли-ман-1';
/** A word no other test puts into a name, so a search shows only these firms. */
const tag = () => newPhone().slice(-6);
const firm = (name: string) => givenAccount({ role: 'firm', name });

test('[003-AC1] approved firms in the Tajik alphabet, with a logo or a sign', async ({ page, context }) => {
  const word = tag();
  for (const name of ['Ҷаҳон', 'Чой', 'Ҳисор', 'Хатлон', 'Ғалла', 'Гул']) await firm(`${name} ${word}`);
  await givenAccount({ role: 'firm', status: 'pending', name: `Интизор ${word}` });
  const logo = await givenLogo((await firm(`Анор ${word}`)).id);
  await givenSignedIn(context);
  await page.goto(`/firms?q=${word}`);
  await expect(page.locator('.product .title')).toHaveText(['Анор', 'Гул', 'Ғалла', 'Хатлон', 'Ҳисор', 'Чой', 'Ҷаҳон'].map((n) => `${n} ${word}`));
  await expect(page.locator(`img[src*="${logo}"]`)).toBeVisible();
  await expect(page.locator('.product', { hasText: 'Гул' }).locator('.ring svg')).toBeVisible();
  await shot(page, '003-AC1');
});

test('[003-AC2] [003-AC3] search by part of the name, and nothing found', async ({ page, context }) => {
  const word = tag();
  await firm(`Ширинии Ҳисор ${word}`);
  await firm(`Орди Суғд ${word}`);
  await givenSignedIn(context);
  await page.goto('/firms');
  await page.getByRole('searchbox').fill(`ҲИСОР ${word}`);
  await button(page, 'Ҷустуҷӯ').click();
  await expect(page.locator('.product .title')).toHaveText([`Ширинии Ҳисор ${word}`]);
  await shot(page, '003-AC2');
  await page.getByRole('searchbox').fill(`нест ${word}`);
  await button(page, 'Ҷустуҷӯ').click();
  await sees(page, 'P40');
  await expect(page.locator('.product')).toHaveCount(0);
  await shot(page, '003-AC3');
});

test('[003-AC5] a shop lands on the firms after the login, the first password and a reset', async ({ page }) => {
  const shop = await givenAccount({ password: 'Az7kQ2mNpR', temporary: true });
  await login(page, shop.phone, 'Az7kQ2mNpR');
  await setPassword(page, OWN);
  await expect(page).toHaveURL('/firms');
  await expect(page.getByRole('heading', { name: 'Фирмаҳо' })).toBeVisible();
  await shot(page, '003-AC5');
  await button(page, 'Баромадан').click();
  await expect(page).toHaveURL('/login');
  await login(page, shop.phone, OWN);
  await expect(page).toHaveURL('/firms');
  await page.getByRole('link', { name: 'Профил' }).click();
  await expect(page).toHaveURL('/profile');
  await button(page, 'Баромадан').click();
  await expect(page).toHaveURL('/login');
  await page.goto('/forgot');
  await page.getByLabel('Рақами телефон').fill(shop.phone);
  await button(page, 'Фиристодани код').click();
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  await expect.poll(() => db.query('select 1 from phone_codes where phone = $1', [`+992${shop.phone}`]).then((r) => r.rowCount)).toBeGreaterThan(0);
  await enterCode(page, await lastCode(shop.phone));
  await setPassword(page, `${OWN}-2`);
  await expect(page).toHaveURL('/firms');
});

test('[003-AC5] a firm lands on its profile', async ({ page }) => {
  const own = await givenAccount({ role: 'firm', password: OWN });
  await login(page, own.phone, OWN);
  await expect(page).toHaveURL('/profile');
});
