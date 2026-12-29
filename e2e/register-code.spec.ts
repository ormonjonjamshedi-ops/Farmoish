import { expect, test } from '@playwright/test';
import { ageCodes, fiveCodesToday, givenAccount, lastCode, newPhone, refusedPhone, smsTo } from './fixtures.js';
import { askCode, button, enterCode, sees, shot, text } from './helpers.js';

const wrong = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

test('[001-AC5] a category must be chosen first', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Бақайдгирӣ' }).click();
  await expect(page.getByRole('heading', { name: 'Шумо кистед?' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(2);
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await shot(page, '001-AC5');
  await page.getByRole('link', { name: 'Фирма' }).click();
  await expect(page.getByLabel('Рақами телефон')).toBeVisible();
});

test('[001-AC6] a code is sent to the number, also written with spaces and the prefix', async ({ page }) => {
  const phone = newPhone();
  await askCode(page, 'Мағоза', `+992 ${phone.slice(0, 2)} ${phone.slice(2)}`);
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  expect(await smsTo(phone)).toEqual([expect.stringMatching(/^Farmoish: коди шумо \d{6}\./)]);
  await shot(page, '001-AC6');
});

test('[001-AC7] a short number gets P02 and no SMS', async ({ page }) => {
  await askCode(page, 'Мағоза', '90011');
  await sees(page, 'P02');
  await expect(page.getByLabel('Рақами телефон')).toHaveValue('90011');
  expect(await smsTo('90011')).toEqual([]);
  await shot(page, '001-AC7');
});

for (const [category, heading] of [['Фирма', 'Маълумоти фирма'], ['Мағоза', 'Маълумоти мағоза']] as const) {
  test(`[001-AC8] the right code opens the form: ${category}`, async ({ page }) => {
    const phone = newPhone();
    await askCode(page, category, phone);
    await expect(page.getByLabel('Коди SMS')).toBeVisible();
    await enterCode(page, await lastCode(phone));
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await shot(page, '001-AC8', category === 'Фирма' ? '' : '-shop');
    // The confirmed number survives a reload, so no second SMS is needed.
    await page.reload();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  });
}

test('[001-AC9] wrong and expired codes get P03', async ({ page }) => {
  const phone = newPhone();
  await askCode(page, 'Фирма', phone);
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  const code = await lastCode(phone);
  await enterCode(page, wrong(code));
  await sees(page, 'P03');
  await shot(page, '001-AC9');
  await ageCodes(phone, 301);
  await enterCode(page, code);
  await sees(page, 'P03');
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
});

test('[001-AC10] the fifth wrong try gets P04 and the code is dead', async ({ page }) => {
  const phone = newPhone();
  await askCode(page, 'Фирма', phone);
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  const code = await lastCode(phone);
  for (let k = 0; k < 5; k += 1) {
    const answer = page.waitForResponse('**/api/register/verify');
    await enterCode(page, wrong(code));
    await answer;
  }
  await sees(page, 'P04');
  await shot(page, '001-AC10');
  await enterCode(page, code);
  await sees(page, 'P03');
});

test('[001-AC11] the sixth request in 24 hours gets P05', async ({ page }) => {
  const phone = newPhone();
  await fiveCodesToday(phone, 'register');
  await askCode(page, 'Фирма', phone);
  await sees(page, 'P05');
  expect(await smsTo(phone)).toEqual([]);
  await shot(page, '001-AC11');
});

test('[001-AC12] the button counts the seconds down and then sends a new code', async ({ page }) => {
  const phone = newPhone();
  await page.clock.install();
  await askCode(page, 'Фирма', phone);
  const waiting = page.getByRole('button', { name: /^Коди нав: баъди \d+ сония$/ });
  await expect(waiting).toBeDisabled();
  await shot(page, '001-AC12');
  await ageCodes(phone, 20);
  // Asking again for the same number sends nothing and shows the seconds that are really left.
  await askCode(page, 'Фирма', phone);
  await expect(waiting).toBeDisabled();
  expect(Number((await waiting.textContent())!.match(/\d+/)![0])).toBeLessThanOrEqual(40);
  expect(await smsTo(phone)).toHaveLength(1);
  await page.clock.fastForward(41_000);
  await ageCodes(phone, 41);
  await button(page, 'Коди нав').click();
  await expect(waiting).toBeDisabled();
  expect(await smsTo(phone)).toHaveLength(2);
});

test('[001-AC12] [001-AC13] a refused new code shows P06 and counts the seconds again', async ({ page }) => {
  const phone = newPhone();
  await page.clock.install();
  await askCode(page, 'Фирма', phone);
  const waiting = page.getByRole('button', { name: /^Коди нав: баъди \d+ сония$/ });
  await expect(waiting).toBeDisabled();
  await page.clock.fastForward(61_000);
  await page.route('**/api/codes', (route) => route.fulfill({ status: 502, json: { code: 'P06' } }));
  await button(page, 'Коди нав').click();
  await sees(page, 'P06');
  await expect(waiting).toBeDisabled();
});

test('[001-AC13] a refused SMS gets P06', async ({ page }) => {
  await askCode(page, 'Фирма', refusedPhone());
  await sees(page, 'P06');
  await expect(page.getByLabel('Коди SMS')).toHaveCount(0);
  await shot(page, '001-AC13');
});

for (const [ac, status, key] of [['001-AC14', 'pending', 'P07'], ['001-AC15', 'approved', 'P08']] as const) {
  test(`[${ac}] a ${status} number gets ${key} and no form`, async ({ page }) => {
    const { phone } = await givenAccount({ status });
    await askCode(page, 'Мағоза', phone);
    await expect(page.getByLabel('Коди SMS')).toBeVisible();
    await enterCode(page, await lastCode(phone));
    await sees(page, key);
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('main').getByRole('link', { name: 'Даромадан' })).toHaveCount(status === 'approved' ? 1 : 0);
    await shot(page, ac);
  });
}

test('[001-AC66] a failed code request shows P28 with «Аз нав» and keeps the number', async ({ page }) => {
  const phone = newPhone();
  await page.route('**/api/codes', (route) => route.fulfill({ status: 500, json: { code: 'P28' } }));
  await askCode(page, 'Фирма', phone);
  await sees(page, 'P28');
  await expect(page.getByLabel('Рақами телефон')).toHaveValue(phone);
  await page.unroute('**/api/codes');
  await button(page, 'Аз нав').click();
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  await expect(page.getByText(text('P28'))).toBeHidden();
});
