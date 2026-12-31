import { expect, test } from '@playwright/test';
import { db, fiveCodesToday, givenAccount, givenSignedIn, lastCode, newPhone, refusedPhone, signIn, smsTo } from './fixtures.js';
import { button, enterCode, login, sees, setPassword, shot, text } from './helpers.js';

const OWN = 'Пароли-ман-1';
const ended = new Date(Date.now() - 1000);
const profile = '/profile';
// Since 003 a shop starts on the list of firms.
const firms = '/firms';

test.describe('admin', () => {
  test('[001-AC24] a right password alone does not sign the admin in', async ({ page }) => {
    const { phone } = await givenAccount({ role: 'admin', password: OWN });
    await login(page, phone, OWN);
    await expect(page.getByLabel('Коди SMS')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Коди нав: баъди \d+ сония$/ })).toBeDisabled();
    expect(await smsTo(phone)).toHaveLength(1);
    await shot(page, '001-AC24');
    await enterCode(page, '000000');
    await sees(page, 'P03');
    await page.goto('/admin/requests');
    await sees(page, 'P26');
  });

  test('[001-AC25] the right code opens the list', async ({ page }) => {
    const { phone } = await givenAccount({ role: 'admin', password: OWN });
    await login(page, phone, OWN);
    await expect(page.getByLabel('Коди SMS')).toBeVisible();
    await enterCode(page, await lastCode(phone));
    await expect(page).toHaveURL('/admin/requests');
    await expect(page.getByRole('heading', { name: 'Дархостҳо' })).toBeVisible();
    await shot(page, '001-AC25');
  });

  test('[001-AC13] a refused SMS shows P06 at the admin login', async ({ page }) => {
    const { phone } = await givenAccount({ role: 'admin', password: OWN, phone: refusedPhone() });
    await login(page, phone, OWN);
    await sees(page, 'P06');
  });

  test('[001-AC11] five admin codes in 24 hours are the limit', async ({ page }) => {
    const { phone } = await givenAccount({ role: 'admin', password: OWN });
    await fiveCodesToday(phone, 'admin_login');
    await login(page, phone, OWN);
    await sees(page, 'P05');
  });

  test('[001-AC53] an ended admin session asks for the password and the code again', async ({ page, context }) => {
    const { id, phone } = await givenAccount({ role: 'admin', password: OWN });
    await signIn(context, id, ended);
    await page.goto('/admin/requests');
    await expect(page).toHaveURL('/login');
    await shot(page, '001-AC53');
    await login(page, phone, OWN);
    await expect(page.getByLabel('Коди SMS')).toBeVisible();
  });
});

test('[001-AC42] the own password comes before every other page', async ({ page }) => {
  const { phone } = await givenAccount({ password: 'Az7kQ2mNpR', temporary: true });
  await login(page, phone, 'Az7kQ2mNpR');
  await expect(page.getByRole('heading', { name: 'Пароли худро гузоред' })).toBeVisible();
  await page.goto(profile);
  await expect(page).toHaveURL('/password');
  await shot(page, '001-AC42');
});

test('[001-AC43] own password opens the profile and the SMS password is dead', async ({ page }) => {
  const { phone } = await givenAccount({ password: 'Az7kQ2mNpR', temporary: true });
  await login(page, phone, 'Az7kQ2mNpR');
  await setPassword(page, OWN);
  await expect(page).toHaveURL(firms);
  await expect(page.getByText('Мағозаи «Баракат»').first()).toBeVisible();
  await shot(page, '001-AC43');
  await page.context().clearCookies({ name: 'sid' });
  await login(page, phone, 'Az7kQ2mNpR');
  await sees(page, 'P23');
});

test('[001-AC45] the eye shows the typed password and hides it again', async ({ page }) => {
  await page.goto('/login');
  const field = page.getByLabel('Парол', { exact: true });
  await field.fill(OWN);
  await expect(field).toHaveAttribute('type', 'password');
  await button(page, 'Паролро нишон додан').click();
  await expect(field).toHaveAttribute('type', 'text');
  await expect(field).toHaveValue(OWN);
  await expect(field).toBeFocused();
  await expect(page).toHaveURL('/login');
  await shot(page, '001-AC45', '-eye');
  await button(page, 'Паролро пинҳон кардан').click();
  await expect(field).toHaveAttribute('type', 'password');
  await expect(field).toHaveValue(OWN);
});

test('[001-AC43] each new password has its own eye', async ({ page, context }) => {
  const { id } = await givenAccount({ password: 'Az7kQ2mNpR', temporary: true });
  await signIn(context, id);
  await page.goto('/password');
  const [one, two] = [page.getByLabel('Пароли нав', { exact: true }), page.getByLabel('Паролро боз нависед', { exact: true })];
  await one.fill(OWN);
  await two.fill(OWN);
  await button(page, 'Паролро нишон додан').first().click();
  await expect(one).toHaveAttribute('type', 'text');
  await expect(two).toHaveAttribute('type', 'password');
  await button(page, 'Паролро нишон додан').click();
  await expect(two).toHaveAttribute('type', 'text');
  await shot(page, '001-AC43', '-eye');
});

test('[001-AC44] short or different passwords get P22 and change nothing', async ({ page, context }) => {
  const { id } = await givenAccount({ password: 'Az7kQ2mNpR', temporary: true });
  await signIn(context, id);
  await page.goto('/password');
  for (const [one, two] of [['1234567', '1234567'], ['12345678', '12345679']] as const) {
    await setPassword(page, one, two);
    await sees(page, 'P22');
  }
  await shot(page, '001-AC44');
  const { rows } = await db.query('select password_is_temporary from accounts where id = $1', [id]);
  expect(rows).toEqual([{ password_is_temporary: true }]);
});

for (const role of ['firm', 'shop'] as const) {
  test(`[001-AC45] ${role} login with the own password opens the first page`, async ({ page }) => {
    const { phone } = await givenAccount({ role, password: OWN, name: 'Орди Суғд' });
    await login(page, phone, OWN);
    await expect(page).toHaveURL(role === 'shop' ? firms : profile);
    await expect(page.getByText('Орди Суғд').first()).toBeVisible();
    await shot(page, '001-AC45', role === 'shop' ? '' : '-firm');
  });
}

test('[001-AC45] pressing the button the moment it works sends what was typed before', async ({ page }) => {
  const { phone } = await givenAccount({ password: OWN });
  // Typed before the scripts run; pressed in the same instant the button becomes active.
  await page.addInitScript(([number, password]) => {
    let typed = false;
    new MutationObserver(() => {
      const button = document.querySelector<HTMLButtonElement>('form button[type=submit]');
      const inputs = document.querySelectorAll<HTMLInputElement>('form input');
      if (!typed && button && inputs.length === 2) {
        typed = true;
        inputs[0]!.value = number!;
        inputs[1]!.value = password!;
      } else if (typed && button && !button.disabled && !document.body.dataset.pressed) {
        document.body.dataset.pressed = 'yes';
        button.click();
      }
    }).observe(document, { subtree: true, childList: true, attributes: true });
  }, [phone, OWN]);
  const sent = page.waitForRequest('**/api/auth/login');
  await page.goto('/login');
  expect((await sent).postDataJSON()).toMatchObject({ phone: `+992${phone}`, password: OWN });
  await expect(page).toHaveURL(firms);
});

test('[001-AC4] a language chosen on the login screen is kept with the account', async ({ page }) => {
  const { phone, id } = await givenAccount({ password: OWN, lang: 'tg' });
  await page.goto('/login');
  await button(page, 'Русский').click();
  await page.getByLabel('Номер телефона').fill(phone);
  await page.getByLabel('Пароль', { exact: true }).fill(OWN);
  await button(page, 'Войти').click();
  await expect(page).toHaveURL(firms);
  expect((await db.query('select lang from accounts where id = $1', [id])).rows).toEqual([{ lang: 'ru' }]);
});

test('[001-AC45] the login screen sends a signed-in person on', async ({ page, context }) => {
  await givenSignedIn(context);
  await page.goto('/login');
  await expect(page).toHaveURL(firms);
});

test('[001-AC46] the same answer for wrong, unknown, pending and rejected', async ({ page }) => {
  const phones = [newPhone(), ...(await Promise.all((['approved', 'pending', 'rejected'] as const).map((status) => givenAccount({ status, password: OWN })))).map((a) => a.phone)];
  const seen = new Set<string>();
  for (const [k, phone] of phones.entries()) {
    await login(page, phone, k === 1 ? 'хато-аст-1' : OWN);
    await sees(page, 'P23');
    await expect(page).toHaveURL('/login');
    seen.add(await page.getByRole('main').innerText());
  }
  expect(seen.size).toBe(1);
  await shot(page, '001-AC46');
});

test('[001-AC47] the fifth wrong password locks the number, also for the right password', async ({ page }) => {
  const { phone } = await givenAccount({ password: OWN });
  await login(page, phone, 'хато-аст-1');
  for (let k = 2; k <= 5; k += 1) {
    await sees(page, 'P23');
    const answer = page.waitForResponse('**/api/auth/login');
    await button(page, 'Даромадан').click();
    await answer;
  }
  await sees(page, 'P24');
  await shot(page, '001-AC47');
  await login(page, phone, OWN);
  await sees(page, 'P24');
  await expect(page).toHaveURL('/login');
});

test.describe('forgotten password', () => {
  const askReset = async (page: Parameters<typeof login>[0], phone: string) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Паролро фаромӯш кардам' }).click();
    await expect(page).toHaveURL('/forgot');
    await page.getByLabel('Рақами телефон').fill(phone);
    await button(page, 'Фиристодани код').click();
  };

  test('[001-AC50] every number gets the same screen, only an approved account gets the SMS', async ({ page }) => {
    const [approved, pending] = await Promise.all([givenAccount({ password: OWN }), givenAccount({ status: 'pending' })]);
    const seen = new Set<string>();
    for (const phone of [approved.phone, pending.phone, newPhone()]) {
      await askReset(page, phone);
      await sees(page, 'P25');
      await expect(page.getByLabel('Коди SMS')).toBeVisible();
      seen.add((await page.getByRole('main').innerText()).replace(/\d+ сония/, ''));
      await enterCode(page, '000000');
      await sees(page, 'P03');
    }
    expect(seen.size).toBe(1);
    await shot(page, '001-AC50');
    await expect.poll(() => smsTo(approved.phone)).toHaveLength(1);
    expect(await smsTo(pending.phone)).toEqual([]);
  });

  test('[001-AC65] a refused SMS changes nothing on the screen', async ({ page }) => {
    const { phone } = await givenAccount({ password: OWN, phone: refusedPhone() });
    await askReset(page, phone);
    await sees(page, 'P25');
    await expect(page.getByLabel('Коди SMS')).toBeVisible();
    await expect(page.getByText(text('P06'))).toHaveCount(0);
    await shot(page, '001-AC65');
  });

  test('[001-AC51] a new password opens the profile, lifts the lock and ends other sessions', async ({ page, browser }) => {
    const { id, phone } = await givenAccount({ password: OWN });
    const other = await browser.newContext({ locale: 'tg' });
    await signIn(other, id);
    await db.query(`insert into login_attempts (phone, wrong_in_a_row, locked_until) values ($1, 0, now() + interval '15 minutes')`, [`+992${phone}`]);
    await askReset(page, phone);
    await expect.poll(() => smsTo(phone)).toHaveLength(1);
    await enterCode(page, await lastCode(phone));
    await expect(page.getByRole('heading', { name: 'Пароли нав' })).toBeVisible();
    await setPassword(page, '123', '123');
    await sees(page, 'P22');
    await setPassword(page, 'Пароли-нав-2');
    await expect(page).toHaveURL(firms);
    // The language of the page is kept with the account (AC4).
    expect((await db.query('select lang from accounts where id = $1', [id])).rows).toEqual([{ lang: 'tg' }]);
    await shot(page, '001-AC51');
    const there = await other.newPage();
    await there.goto(profile);
    await expect(there).toHaveURL('/login');
    await login(there, phone, 'Пароли-нав-2');
    await expect(there).toHaveURL(firms);
    await other.close();
  });
});

test('[001-AC52] an ended session opens the login screen', async ({ page, context }) => {
  const { id } = await givenAccount();
  await signIn(context, id, ended);
  await page.goto(profile);
  await expect(page).toHaveURL('/login');
  await expect(page.getByLabel('Парол', { exact: true })).toBeVisible();
  await shot(page, '001-AC52');
});

test('[001-AC54] logout ends this device only and opens the login screen', async ({ page, context, browser }) => {
  const { id } = await givenSignedIn(context);
  const other = await browser.newContext({ locale: 'tg' });
  await signIn(other, id);
  await page.goto(profile);
  await button(page, 'Баромадан').click();
  await expect(page).toHaveURL('/login');
  await shot(page, '001-AC54');
  await page.goto(profile);
  await sees(page, 'P26');
  const there = await other.newPage();
  await there.goto(profile);
  await expect(there.getByRole('heading', { name: 'Профил' })).toBeVisible();
  await other.close();
});
