import { readdirSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { messages, type Lang, type MessageKey } from '../src/contracts/messages.js';

/** The evidence folder of the change the AC belongs to, while it is under work; an archived one is never overwritten. */
const folder = (ac: string) => {
  const change = readdirSync('changes').find((name) => name.startsWith(ac.slice(0, 4)));
  return change ? `changes/${change}/evidence` : 'test-results/evidence';
};
export const shot = async (page: Page, ac: string, name = '') => {
  // The page may have arrived while its waiting screen still stands in front of it.
  await expect(page.locator('.bone')).toHaveCount(0);
  // So may the page without its map, which is loaded last.
  await expect(page.locator('.map-box:not(.leaflet-container)')).toHaveCount(0);
  // On a picture of the whole page the phone's bottom bar belongs at the end, not over the middle.
  await page.screenshot({ path: `${folder(ac)}/${ac}${name}.png`, fullPage: true, style: '@media (max-width: 899px) { .board { display: flex; flex-direction: column } .nav { position: static !important; order: 1 } .app { padding-bottom: 0 !important } }' });
};

export const text = (key: MessageKey, lang: Lang = 'tg'): string => messages[key][lang];
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const sees = (page: Page, key: MessageKey) => expect(page.getByText(text(key), { exact: true }).first()).toBeVisible();

/** From now on the API fails for this browser, until `repairApi`. */
export const breakApi = (page: Page) => page.context().addCookies([{ name: 'e2e_fail', value: '1', url: 'http://localhost:3100' }]);
export const repairApi = (page: Page) => page.context().clearCookies({ name: 'e2e_fail' });

export async function askCode(page: Page, category: 'Фирма' | 'Мағоза', phone: string) {
  await page.goto('/register');
  await page.getByRole('link', { name: category }).click();
  await page.getByLabel('Рақами телефон').fill(phone);
  await button(page, 'Фиристодани код').click();
}

export async function enterCode(page: Page, code: string) {
  await page.getByLabel('Коди SMS').fill(code);
  await button(page, 'Тасдиқ кардан').click();
}

/** From the first page of the registration to the open form. */
export async function openForm(page: Page, category: 'Фирма' | 'Мағоза', phone: string, codeOf: (phone: string) => Promise<string>) {
  await askCode(page, category, phone);
  await expect(page.getByLabel('Коди SMS')).toBeVisible();
  await enterCode(page, await codeOf(phone));
  await expect(page.getByLabel(category === 'Фирма' ? 'Номи фирма' : 'Номи мағоза')).toBeVisible();
}

/** Map pictures come from the test itself, never from the internet. Returns the addresses asked for. */
export async function fakeTiles(page: Page) {
  const asked: string[] = [];
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkmPn/PwAFLgKXOrwz5AAAAABJRU5ErkJggg==', 'base64');
  await page.route('**/test-tiles/**', (route) => { asked.push(route.request().url()); return route.fulfill({ contentType: 'image/png', body: png }); });
  return asked;
}
/** Presses the middle of the map, once there is a map: it is loaded after the rest of the page. */
export const pressMap = (page: Page) => page.locator('.map-box.leaflet-container').click();
export const marker = (page: Page) => page.locator('.leaflet-marker-icon');

/** Holds back the page's scripts, as on a slow phone, until the returned function is called. */
export async function holdScripts(page: Page) {
  let ready = () => {};
  const wait = new Promise<void>((resolve) => { ready = resolve; });
  await page.route('**/_next/static/**/*.js', async (route) => { await wait; await route.continue(); });
  return () => ready();
}

export async function login(page: Page, phone: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Рақами телефон').fill(phone);
  await page.getByLabel('Парол', { exact: true }).fill(password);
  await button(page, 'Даромадан').click();
}

export async function setPassword(page: Page, password: string, repeat = password) {
  await page.getByLabel('Пароли нав').fill(password);
  await page.getByLabel('Паролро боз нависед').fill(repeat);
  await button(page, 'Нигоҳ доштан ва даромадан').click();
}

/** A request the site itself does not offer at this moment, sent from the open page with its cookies. */
export const direct = (page: Page, method: string, path: string, body?: object) => page.evaluate(async ([method, path, body]) => {
  const answer = await fetch(`/api${path}`, { method, ...(body && { headers: { 'content-type': 'application/json' }, body }) });
  return { status: answer.status, body: await answer.json().catch(() => ({})) as Record<string, unknown> };
}, [method, path, body && JSON.stringify(body)] as const);
