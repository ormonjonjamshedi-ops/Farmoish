import { expect, test, type Page } from '@playwright/test';
import { db, givenAccount, givenFile, givenSignedIn, newPhone, refusedPhone, signIn, smsTo, type Given } from './fixtures.js';
import { button, fakeTiles, holdScripts, login, sees, shot, text } from './helpers.js';

let counter = 0;
const pending = (change: Partial<Given> = {}) => givenAccount({ status: 'pending', name: `Дархости ${process.pid}-${(counter += 1)}`, smsState: 'none', ...change });
const row = (page: Page, name: string) => page.locator('.request').filter({ hasText: name });
const saved = async (id: string) => (await db.query('select * from accounts where id = $1', [id])).rows[0];
const openRequest = (page: Page, id: string) => page.goto(`/admin/requests/${id}`);
const resend = (page: Page, name: string) => row(page, name).getByRole('button', { name: 'Дубора фиристодан' });
const passwordIn = (sms: string) => sms.match(/Парол: (\S+)\./)![1]!;
const P15 = /^Farmoish: ба шумо иҷозат дода шуд\. Парол: \S{10}\. Даромадан: http:\/\/localhost:3100$/;

test.beforeEach(async ({ page, context }) => {
  await fakeTiles(page);
  await givenSignedIn(context, { role: 'admin' });
});

test('[001-AC31] shop approved and password sent, which the admin never sees', async ({ page }) => {
  const shop = await pending();
  const answers: string[] = [];
  page.on('response', async (response) => { if (response.url().includes('/approve')) answers.push(await response.text()); });
  await openRequest(page, shop.id);
  await button(page, 'Иҷозат додан').click();
  await expect(page).toHaveURL('/admin/requests?status=approved');
  await expect(row(page, shop.name)).toBeVisible();
  expect(await saved(shop.id)).toMatchObject({ status: 'approved' });
  const [sms] = await smsTo(shop.phone);
  expect(sms).toMatch(P15);
  expect(answers).toEqual(['{"smsFailed":false}']);
  await expect(page.locator('body')).not.toContainText(passwordIn(sms!));
  await shot(page, '001-AC31');
});

test('[001-AC32] firm approved with its size', async ({ page }) => {
  const firm = await pending({ role: 'firm' });
  await openRequest(page, firm.id);
  await page.getByText('Калон', { exact: true }).click();
  await shot(page, '001-AC32', '-form');
  await button(page, 'Иҷозат додан').click();
  await expect(row(page, firm.name)).toContainText('Калон');
  expect(await saved(firm.id)).toMatchObject({ status: 'approved', size: 'large' });
  expect(await smsTo(firm.phone)).toEqual([expect.stringMatching(P15)]);
  await shot(page, '001-AC32');
});

test('[001-AC32] a size chosen before the page is ready is not lost', async ({ page }) => {
  const firm = await pending({ role: 'firm' });
  const ready = await holdScripts(page);
  await page.goto(`/admin/requests/${firm.id}`, { waitUntil: 'commit' });
  await page.getByText('Калон', { exact: true }).click();
  ready();
  await button(page, 'Иҷозат додан').click();
  await expect(row(page, firm.name)).toContainText('Калон');
  expect(await saved(firm.id)).toMatchObject({ status: 'approved', size: 'large' });
});

test('[001-AC33] no size, no action, for a request and for a new firm', async ({ page }) => {
  const firm = await pending({ role: 'firm' });
  await openRequest(page, firm.id);
  await button(page, 'Иҷозат додан').click();
  await sees(page, 'P16');
  expect(await saved(firm.id)).toMatchObject({ status: 'pending' });
  await shot(page, '001-AC33');
  const phone = newPhone();
  await page.goto('/admin/firms/new');
  await page.getByLabel('Номи фирма').fill('Орди Суғд');
  await page.getByLabel('Рақами телефон').fill(phone);
  await button(page, 'Илова кардан ва фиристодани SMS').click();
  await sees(page, 'P16');
  expect((await db.query('select 1 from accounts where phone = $1', [`+992${phone}`])).rows).toEqual([]);
});

test('[001-AC34] rejected with a reason and SMS', async ({ page }) => {
  const shop = await pending();
  await openRequest(page, shop.id);
  await button(page, 'Рад кардан').click();
  await page.getByLabel('Сабаби рад').fill('Сурати патент хонда намешавад');
  await shot(page, '001-AC34', '-form');
  await button(page, 'Рад кардан ва фиристодани SMS').click();
  await expect(page).toHaveURL('/admin/requests?status=rejected');
  await expect(row(page, shop.name)).toContainText('Сурати патент хонда намешавад');
  expect(await saved(shop.id)).toMatchObject({ status: 'rejected', reject_reason: 'Сурати патент хонда намешавад' });
  expect(await smsTo(shop.phone)).toEqual(['Farmoish: дархост рад шуд. Сабаб: Сурати патент хонда намешавад. Метавонед дубора фиристед: http://localhost:3100']);
  await shot(page, '001-AC34');
});

test('[001-AC35] an empty reason gets P18 and changes nothing; the rejection can be taken back', async ({ page }) => {
  const shop = await pending();
  await openRequest(page, shop.id);
  await button(page, 'Рад кардан').click();
  await button(page, 'Рад кардан ва фиристодани SMS').click();
  await sees(page, 'P18');
  await shot(page, '001-AC35');
  await button(page, 'Бекор кардан').click();
  await expect(button(page, 'Иҷозат додан')).toBeVisible();
  expect(await saved(shop.id)).toMatchObject({ status: 'pending' });
  expect(await smsTo(shop.phone)).toEqual([]);
});

test('[001-AC36] an answered request gets P19, keeps its status and sends no SMS', async ({ page }) => {
  const [one, two] = [await pending(), await pending()];
  await openRequest(page, one.id);
  await expect(button(page, 'Иҷозат додан')).toBeEnabled();
  await db.query(`update accounts set status = 'rejected', reject_reason = 'x', decided_at = now() where id = $1`, [one.id]);
  await button(page, 'Иҷозат додан').click();
  await sees(page, 'P19');
  await shot(page, '001-AC36');
  await openRequest(page, two.id);
  await button(page, 'Рад кардан').click();
  await page.getByLabel('Сабаби рад').fill('Дер');
  await db.query(`update accounts set status = 'approved', decided_at = now() where id = $1`, [two.id]);
  await button(page, 'Рад кардан ва фиристодани SMS').click();
  await sees(page, 'P19');
  expect([(await saved(one.id)).status, (await saved(two.id)).status]).toEqual(['rejected', 'approved']);
  expect([...(await smsTo(one.phone)), ...(await smsTo(two.phone))]).toEqual([]);
});

async function addFirm(page: Page, name: string, phone: string) {
  await page.goto('/admin/firms/new');
  await page.getByLabel('Номи фирма').fill(name);
  await page.getByLabel('Рақами телефон').fill(phone);
  await page.getByText('Хурд', { exact: true }).click();
  await button(page, 'Илова кардан ва фиристодани SMS').click();
}

test('[001-AC37] admin adds a firm', async ({ page }) => {
  const phone = newPhone();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin/requests');
  await page.getByRole('link', { name: 'Илова кардани фирма' }).click();
  await expect(page).toHaveURL('/admin/firms/new');
  await shot(page, '001-AC37', '-form');
  await addFirm(page, 'Фирмаи 37', phone);
  await expect(row(page, 'Фирмаи 37')).toContainText('Хурд');
  const { rows } = await db.query('select role, status, size, name from accounts where phone = $1', [`+992${phone}`]);
  expect(rows).toEqual([{ role: 'firm', status: 'approved', size: 'small', name: 'Фирмаи 37' }]);
  expect(await smsTo(phone)).toEqual([expect.stringMatching(P15)]);
  await shot(page, '001-AC37');
});

test('[001-AC19] a new firm needs a name, [001-AC7] and a full number', async ({ page }) => {
  await addFirm(page, ' ', '90011');
  await sees(page, 'P10');
  await sees(page, 'P02');
});

test('[001-AC38] a taken number gets P20', async ({ page }) => {
  for (const status of ['pending', 'approved'] as const) {
    const taken = await givenAccount({ status, name: 'Номи пешина' });
    await addFirm(page, 'Фирмаи нав', taken.phone);
    await sees(page, 'P20');
    await expect(page.getByLabel('Номи фирма')).toHaveValue('Фирмаи нав');
    expect(await saved(taken.id)).toMatchObject({ name: 'Номи пешина', status });
  }
  await shot(page, '001-AC38');
});

test('[001-AC62] an added firm replaces the rejected request', async ({ page }) => {
  const old = await givenAccount({ status: 'rejected', name: 'Радшудаи 62', reason: 'x' });
  await addFirm(page, 'Фирмаи 62', old.phone);
  await expect(row(page, 'Фирмаи 62')).toBeVisible();
  expect(await saved(old.id)).toBeUndefined();
  await page.goto('/admin/requests?status=rejected');
  await expect(row(page, 'Радшудаи 62')).toHaveCount(0);
  await shot(page, '001-AC62');
});

test('[001-AC39] a refused SMS keeps the status and P21 is shown', async ({ page }) => {
  const [yes, no] = [await pending({ phone: refusedPhone() }), await pending({ phone: refusedPhone() })];
  await openRequest(page, yes.id);
  await button(page, 'Иҷозат додан').click();
  await expect(row(page, yes.name)).toContainText(text('P21'));
  await shot(page, '001-AC39');
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot(page, '001-AC39', '-computer');
  await openRequest(page, no.id);
  await button(page, 'Рад кардан').click();
  await page.getByLabel('Сабаби рад').fill('Сабаб');
  await button(page, 'Рад кардан ва фиристодани SMS').click();
  await expect(row(page, no.name)).toContainText(text('P21'));
  expect([(await saved(yes.id)).status, (await saved(no.id)).status]).toEqual(['approved', 'rejected']);
});

test('[001-AC63] sending again is offered for a rejection and until the own password is set', async ({ page }) => {
  const waiting = await givenAccount({ name: 'Нав 63', password: 'Az7kQ2mNpR', temporary: true });
  const rejected = await givenAccount({ name: 'Рад 63', status: 'rejected', reason: 'x' });
  await page.goto('/admin/requests?status=approved');
  await expect(resend(page, waiting.name)).toBeVisible();
  await shot(page, '001-AC63');
  await page.goto('/admin/requests?status=rejected');
  await expect(resend(page, rejected.name)).toBeVisible();
  await openRequest(page, waiting.id);
  await expect(button(page, 'Дубора фиристодан')).toBeVisible();
});

test('[001-AC64] no button after the own password, and a page left open cannot replace it', async ({ page }) => {
  const own = await givenAccount({ name: 'Худ 64', password: 'Пароли-ман-1' });
  const late = await givenAccount({ name: 'Дер 64', password: 'Az7kQ2mNpR', temporary: true });
  await page.goto('/admin/requests?status=approved');
  await expect(row(page, own.name)).toBeVisible();
  await expect(resend(page, own.name)).toHaveCount(0);
  await shot(page, '001-AC64');
  await expect(resend(page, late.name)).toBeEnabled();
  await db.query('update accounts set password_is_temporary = false where id = $1', [late.id]);
  const before = (await saved(late.id)).password_hash;
  await resend(page, late.name).click();
  await expect(resend(page, late.name)).toHaveCount(0);
  expect((await saved(late.id)).password_hash).toBe(before);
  expect(await smsTo(late.phone)).toEqual([]);
});

test('[001-AC40] a new password works and the old one does not', async ({ page, browser }) => {
  const shop = await givenAccount({ name: 'Мағозаи 40', password: 'Az7kQ2mNpR', temporary: true, smsState: 'failed' });
  await page.goto('/admin/requests?status=approved');
  await expect(row(page, shop.name)).toContainText(text('P21'));
  await resend(page, shop.name).click();
  await expect(row(page, shop.name)).not.toContainText(text('P21'));
  await expect(row(page, shop.name)).toContainText('Фиристода шуд');
  await shot(page, '001-AC40');
  const [sms] = await smsTo(shop.phone);
  const there = await (await browser.newContext({ locale: 'tg' })).newPage();
  await login(there, shop.phone, 'Az7kQ2mNpR');
  await sees(there, 'P23');
  const answer = there.waitForResponse('**/api/auth/login');
  await login(there, shop.phone, passwordIn(sms!));
  // Told apart from a page that opens late, should this ever fail again.
  expect(await (await answer).json()).toEqual({ step: 'set-password' });
  await expect(there).toHaveURL('/password');
  await there.context().close();
});

test('[001-AC41] the same reason is sent again', async ({ page }) => {
  const shop = await givenAccount({ name: 'Мағозаи 41', status: 'rejected', reason: 'Нуқта нодуруст', smsState: 'failed' });
  await page.goto('/admin/requests?status=rejected');
  await resend(page, shop.name).click();
  await expect(row(page, shop.name)).toContainText('Фиристода шуд');
  expect(await smsTo(shop.phone)).toEqual([expect.stringContaining('Сабаб: Нуқта нодуруст.')]);
  await shot(page, '001-AC41');
});

test('[001-AC66] a failed answer shows P28 with «Аз нав» and changes nothing', async ({ page }) => {
  const shop = await pending();
  await givenFile(shop.id, 'photo');
  await openRequest(page, shop.id);
  await page.route('**/approve', (route) => route.fulfill({ status: 500, json: { code: 'P28' } }));
  await button(page, 'Иҷозат додан').click();
  await sees(page, 'P28');
  await shot(page, '001-AC66', '-action');
  expect(await saved(shop.id)).toMatchObject({ status: 'pending' });
  await page.unroute('**/approve');
  await button(page, 'Аз нав').click();
  await expect(row(page, shop.name)).toBeVisible();
});

test('[001-AC53] a session that ends while a request is open leads to the login screen', async ({ page, context }) => {
  const shop = await pending();
  const admin = await givenAccount({ role: 'admin' });
  await signIn(context, admin.id);
  await openRequest(page, shop.id);
  await expect(button(page, 'Иҷозат додан')).toBeEnabled();
  await db.query('update sessions set ends_at = now() where account_id = $1', [admin.id]);
  await button(page, 'Иҷозат додан').click();
  await expect(page).toHaveURL('/login');
  expect(await saved(shop.id)).toMatchObject({ status: 'pending' });
});
