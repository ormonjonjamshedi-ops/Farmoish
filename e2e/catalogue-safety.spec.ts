import { expect, test as plain, type Page } from '@playwright/test';
import { cameraIsOff, cameraIsOn, test } from './camera.js';
import { givenAccount, givenProduct, givenSignedIn, signIn } from './fixtures.js';
import { button, sees, shot } from './helpers.js';

const CODE = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>';
const hacked = (page: Page) => page.evaluate(() => 'hacked' in window);

plain('[002-AC1] [002-AC31] a name and a description are text, never a program', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm' });
  const product = await givenProduct(firm.id, { name: CODE, description: CODE });
  await signIn(context, firm.id);
  await page.goto('/catalogue');
  await expect(page.locator('.product .title')).toHaveText(CODE);
  expect(await hacked(page)).toBe(false);
  await page.goto(`/catalogue?q=${encodeURIComponent('<img src=x')}`);
  await expect(page.locator('.product .title')).toHaveText(CODE);
  expect(await hacked(page)).toBe(false);
  await page.goto(`/catalogue/${product.id}`);
  await expect(page.getByLabel('Номи мол')).toHaveValue(CODE);
  expect(await hacked(page)).toBe(false);
  await signIn(context, (await givenAccount({ role: 'admin' })).id);
  await page.goto(`/admin/firms/${firm.id}/catalogue`);
  await expect(page.locator('.product .text')).toHaveText(CODE);
  await expect(page.locator('.product img')).toHaveCount(1);
  expect(await hacked(page)).toBe(false);
});

plain('[002-AC33] a visitor, a shop and another firm get nothing of the firm’s own pages by a direct link', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm' });
  const product = await givenProduct(firm.id, { name: 'Чойи махфӣ', code: '4600' });
  const links = [`/catalogue/${product.id}`, `/files/${product.photoId}`, `/admin/firms/${firm.id}/catalogue`];
  const refused = async (paths: string[]) => {
    for (const path of paths) {
      // Everything the server sends for the link, also what no one would see on the screen.
      expect(await (await page.request.get(path)).text(), path).not.toContain('махфӣ');
      await page.goto(path);
      await sees(page, 'P26');
      if (path === links[0]) await shot(page, '002-AC33');
      await expect(page.locator(`img[src*="${product.photoId}"]`)).toHaveCount(0);
    }
  };
  await refused([...links, '/catalogue', '/catalogue/new']);
  await givenSignedIn(context);
  // A shop may see the picture of a visible product (003); the firm's and the admin's pages stay closed to it.
  await refused([...links.filter((link) => !link.startsWith('/files/')), '/catalogue', '/catalogue/new']);
  await givenSignedIn(context, { role: 'firm' });
  await refused(links);
});

test('[002-AC7] nothing leaves the device while the camera looks', async ({ page, context }) => {
  await givenSignedIn(context, { role: 'firm' });
  await page.goto('/catalogue/new');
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
  // Only the reader itself is fetched, and from our own site.
  expect(asked.filter((line) => !line.startsWith('GET http://localhost:3100/_next/static/') && !line.startsWith('GET blob:'))).toEqual([]);
});
