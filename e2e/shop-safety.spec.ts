import { expect, test as plain } from '@playwright/test';
import { cameraIsOff, cameraIsOn, test } from './camera.js';
import { givenAccount, givenLine, givenProduct, givenSignedIn, signIn } from './fixtures.js';
import { button, sees, shot } from './helpers.js';

const CODE = '<img src=x onerror="window.hacked=1">';

plain('[003-AC32] a visitor, a firm and the admin get nothing of the shop’s pages by a direct link', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm', name: 'Фирмаи махфӣ' });
  const product = await givenProduct(firm.id, { name: 'Чойи махфӣ' });
  const refused = async () => {
    for (const path of ['/firms', `/firms/${firm.id}`, `/firms/${firm.id}/${product.id}`, '/basket', `/basket/${firm.id}`]) {
      // Everything the server sends for the link, also what no one would see on the screen.
      expect(await (await page.request.get(path)).text(), path).not.toContain('махфӣ');
      await page.goto(path);
      await sees(page, 'P26');
    }
  };
  await refused();
  await shot(page, '003-AC32');
  await givenSignedIn(context, { role: 'firm' });
  await refused();
  await givenSignedIn(context, { role: 'admin' });
  await refused();
});

plain('[003-AC33] [003-AC34] a shop finds nothing of another shop’s basket or of a hidden product, not even inside the page', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm' });
  const hidden = await givenProduct(firm.id, { name: 'Чойи махфӣ', hidden: true });
  const other = await givenAccount();
  await givenLine(other.id, firm.id, await givenProduct(firm.id, { name: 'Моли дигарон' }), { quantity: 7 });
  await givenSignedIn(context);
  for (const path of [`/firms/${firm.id}`, `/firms/${firm.id}?q=махфӣ`, `/firms/${firm.id}/${hidden.id}`, `/basket/${firm.id}`]) {
    const sent = await (await page.request.get(path)).text();
    expect(sent, path).not.toContain('Чойи махфӣ');
    expect(sent, path).not.toContain(hidden.photoId);
    if (path.startsWith('/basket')) expect(sent).not.toContain('Моли дигарон');
  }
  await page.goto(`/files/${hidden.photoId}`);
  await sees(page, 'P26');
  await shot(page, '003-AC34');
});

plain('[003-AC1] [003-AC9] [003-AC23] a name and a description are text, never a program', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm', name: CODE });
  const product = await givenProduct(firm.id, { name: CODE, description: CODE });
  const shop = await givenAccount();
  await givenLine(shop.id, firm.id, product);
  await signIn(context, shop.id);
  for (const path of [`/firms?q=${encodeURIComponent('<img src=x')}`, `/firms/${firm.id}`, `/firms/${firm.id}/${product.id}`, '/basket', `/basket/${firm.id}`]) {
    await page.goto(path);
    await expect(page.getByText(CODE).first()).toBeVisible();
    expect(await page.evaluate(() => 'hacked' in window), path).toBe(false);
  }
});

test('[003-AC11] nothing leaves the device while the camera looks on a firm’s page', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm' });
  await givenSignedIn(context);
  await page.goto(`/firms/${firm.id}`);
  await page.waitForLoadState('networkidle');
  const asked: string[] = [];
  context.on('request', (request) => asked.push(`${request.method()} ${request.url()}`));
  await button(page, 'Скан кардани код').click();
  await cameraIsOn(page);
  await expect.poll(() => asked.some((line) => line.includes('.wasm'))).toBe(true);
  // Long enough for many pictures to be looked through.
  await page.waitForTimeout(3000);
  await button(page, 'Пӯшидан').click();
  await cameraIsOff(page);
  expect(asked.filter((line) => !line.startsWith('GET http://localhost:3100/_next/static/') && !line.startsWith('GET blob:'))).toEqual([]);
});
