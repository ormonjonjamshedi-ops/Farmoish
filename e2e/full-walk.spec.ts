import { expect, test } from '@playwright/test';
import { givenAccount, lastCode, newPhone, smsTo } from './fixtures.js';
import { button, enterCode, fakeTiles, login, openForm, pressMap, sees, setPassword, shot } from './helpers.js';

const ADMIN = 'Пароли-админ-1';
const OWN = 'Пароли-ман-1';

for (const category of ['Фирма', 'Мағоза'] as const) {
  test(`[001-AC31] [001-AC45] from the registration to the profile: ${category}`, async ({ page, browser }) => {
    const shop = category === 'Мағоза';
    const name = shop ? 'Мағозаи роҳи пурра' : 'Фирмаи роҳи пурра';
    const phone = newPhone();
    const admin = await givenAccount({ role: 'admin', password: ADMIN });
    await fakeTiles(page);

    // The person registers and cannot sign in yet.
    await openForm(page, category, phone, lastCode);
    await page.getByLabel(shop ? 'Номи мағоза' : 'Номи фирма').fill(name);
    if (shop) {
      await page.getByLabel('Патент ё ҳуҷҷати андоз').setInputFiles('e2e/files/shop.jpg');
      await page.getByLabel('Сурати мағоза').setInputFiles('e2e/files/shop.jpg');
      await pressMap(page);
      await page.getByLabel('Суроға').fill('Душанбе, кӯчаи Айнӣ 12');
    }
    await button(page, 'Фиристодани дархост').click();
    await sees(page, 'P09');

    // The admin signs in with password and code, opens the request and approves it.
    const office = await (await browser.newContext({ locale: 'tg', viewport: { width: 1440, height: 900 } })).newPage();
    await fakeTiles(office);
    await login(office, admin.phone, ADMIN);
    await expect(office.getByLabel('Коди SMS')).toBeVisible();
    await enterCode(office, await lastCode(admin.phone));
    await office.getByRole('link', { name }).click();
    if (shop) await expect.poll(() => office.locator('img.picture').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(500);
    else await office.getByText('Хурд', { exact: true }).click();
    await button(office, 'Иҷозат додан').click();
    await expect(office).toHaveURL('/admin/requests?status=approved');
    await office.context().close();

    // The person signs in with the password from the SMS, sets an own one and later uses it.
    const password = (await smsTo(phone)).at(-1)!.match(/Парол: (\S+)\./)![1]!;
    await login(page, phone, password);
    await setPassword(page, OWN);
    // Since 003 a shop starts on the list of firms.
    const first = shop ? '/firms' : '/profile';
    await expect(page).toHaveURL(first);
    await button(page, 'Баромадан').click();
    await expect(page).toHaveURL('/login');
    await login(page, phone, OWN);
    await expect(page).toHaveURL(first);
    if (shop) await page.getByRole('link', { name: 'Профил' }).click();
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    await shot(page, '001-AC45', shop ? '-walk-shop' : '-walk-firm');
  });
}
