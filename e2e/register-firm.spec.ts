import { expect, test } from '@playwright/test';
import { db, givenAccount, givenFile, lastCode, newPhone } from './fixtures.js';
import { button, openForm, sees, shot, text } from './helpers.js';

const requests = async (phone: string) => (await db.query('select id, role, status, name, lang from accounts where phone = $1', [`+992${phone}`])).rows;

test('[001-AC16] firm request is pending', async ({ page }) => {
  const phone = newPhone();
  await openForm(page, 'Фирма', phone, lastCode);
  await page.getByLabel('Номи фирма').fill('Шириниҳои Ҳисор');
  await button(page, 'Фиристодани дархост').click();
  await sees(page, 'P09');
  expect(await requests(phone)).toEqual([expect.objectContaining({ role: 'firm', status: 'pending', name: 'Шириниҳои Ҳисор', lang: 'tg' })]);
  await shot(page, '001-AC16');
});

test('[001-AC18] a new form replaces the rejected request, also with another category', async ({ page }) => {
  const old = await givenAccount({ status: 'rejected', name: 'Номи кӯҳна', reason: 'Ҳуҷҷат норавшан' });
  await givenFile(old.id, 'document');
  await openForm(page, 'Фирма', old.phone, lastCode);
  await page.getByLabel('Номи фирма').fill('Номи нав');
  await button(page, 'Фиристодани дархост').click();
  await sees(page, 'P09');
  const now = await requests(old.phone);
  expect(now).toEqual([expect.objectContaining({ role: 'firm', status: 'pending', name: 'Номи нав' })]);
  expect(now[0]!.id).not.toBe(old.id);
  await shot(page, '001-AC18');
});

test('[001-AC19] an empty field gets P10 and creates nothing', async ({ page }) => {
  const phone = newPhone();
  await openForm(page, 'Фирма', phone, lastCode);
  for (const name of ['', '   ']) {
    await page.getByLabel('Номи фирма').fill(name);
    await button(page, 'Фиристодани дархост').click();
    await sees(page, 'P10');
    await expect(page.getByLabel('Номи фирма')).toHaveAccessibleDescription(text('P10'));
  }
  expect(await requests(phone)).toEqual([]);
  await shot(page, '001-AC19');
});

test('[001-AC23] data stays in the form', async ({ page }) => {
  const phone = newPhone();
  await openForm(page, 'Фирма', phone, lastCode);
  await page.route('**/api/register/firm', (route) => route.fulfill({ status: 500, json: { code: 'P28' } }));
  await page.getByLabel('Номи фирма').fill('Орди Суғд');
  await button(page, 'Фиристодани дархост').click();
  await sees(page, 'P13');
  await expect(page.getByLabel('Номи фирма')).toHaveValue('Орди Суғд');
  await shot(page, '001-AC23');
  await page.unroute('**/api/register/firm');
  await button(page, 'Фиристодани дархост').click();
  await sees(page, 'P09');
});

test('[001-AC59] without internet nothing is sent and the form is kept', async ({ page, context }) => {
  const phone = newPhone();
  await openForm(page, 'Фирма', phone, lastCode);
  await page.getByLabel('Номи фирма').fill('Орди Суғд');
  await context.setOffline(true);
  await button(page, 'Фиристодани дархост').click();
  await page.getByRole('button', { name: 'Русский' }).click();
  await sees(page, 'P27');
  await expect(page.getByLabel('Номи фирма')).toHaveValue('Орди Суғд');
  await shot(page, '001-AC59', '-form');
  await context.setOffline(false);
  expect(await requests(phone)).toEqual([]);
  await button(page, 'Фиристодани дархост').click();
  await sees(page, 'P09');
});

test('[001-AC8] a form whose confirmation is too old asks for the number again', async ({ page }) => {
  const phone = newPhone();
  await openForm(page, 'Фирма', phone, lastCode);
  await db.query('update tickets set expires_at = now() where phone = $1', [`+992${phone}`]);
  await page.getByLabel('Номи фирма').fill('Орди Суғд');
  await button(page, 'Фиристодани дархост').click();
  await sees(page, 'P03');
  await expect(page.getByLabel('Рақами телефон')).toBeVisible();
});

test('[001-AC8] a number typed before the page is ready is not lost', async ({ page }) => {
  let ready = () => {};
  const wait = new Promise<void>((resolve) => { ready = resolve; });
  await page.route('**/_next/static/**/*.js', async (route) => { await wait; await route.continue(); });
  await page.goto('/register/firm', { waitUntil: 'commit' });
  const phone = newPhone();
  await page.getByLabel('Рақами телефон').fill(phone);
  ready();
  await button(page, 'Фиристодани код').click();
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  expect(await lastCode(phone)).toMatch(/^\d{6}$/);
});
