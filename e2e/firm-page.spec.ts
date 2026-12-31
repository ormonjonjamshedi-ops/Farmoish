import { expect, test as plain, type Page } from '@playwright/test';
import { test, type Shown } from './camera.js';
import { givenAccount, givenLogo, givenProduct, givenSignedIn } from './fixtures.js';
import { button, sees, shot, text } from './helpers.js';

const SCAN = 'Скан кардани код';
const titles = (page: Page) => page.locator('.product .title');
const find = async (page: Page, q: string) => { await page.getByRole('searchbox').fill(q); await button(page, 'Ҷустуҷӯ').click(); await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe(q); };

plain('[003-AC6] [003-AC7] logo, name, phone and the visible products with their prices, newest first', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm', name: 'Орди Норак' });
  const logo = await givenLogo(firm.id);
  await givenProduct(firm.id, { name: 'Кӯҳна', minutesAgo: 5 });
  await givenProduct(firm.id, { name: 'Пинҳон', hidden: true });
  await givenProduct(firm.id, { name: 'Равған', boxPrice: 12000, piecesPerBox: 6, piecePrice: null, discountPrice: 9900, discountUntil: '2099-03-05' });
  await givenSignedIn(context);
  await page.goto('/firms');
  await find(page, 'Орди Норак');
  await page.getByRole('link', { name: 'Орди Норак' }).first().click();
  await expect(page).toHaveURL(`/firms/${firm.id}`);
  await expect(page.getByRole('heading', { name: 'Орди Норак' })).toBeVisible();
  await expect(page.locator(`img[src*="${logo}"]`)).toBeVisible();
  await expect(page.locator(`a[href="tel:+992${firm.phone}"]`)).toBeVisible();
  await expect(titles(page)).toHaveText(['Равған', 'Кӯҳна']);
  await expect(page.locator('.product img.thumb')).toHaveCount(2);
  const discounted = page.locator('.product', { hasText: 'Равған' });
  await expect(discounted.locator('s')).toHaveText('120,00 сомонӣ');
  await expect(discounted).toContainText('99,00 сомонӣ');
  await expect(discounted).toContainText('6 штук');
  await expect(discounted).toContainText('5 март 2099');
  await shot(page, '003-AC6');
  await shot(page, '003-AC7', '-list');
});

plain('[003-AC8] a firm without visible products shows itself and P14', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm', name: 'Фирмаи холӣ' });
  await givenProduct(firm.id, { hidden: true });
  await givenSignedIn(context);
  await page.goto(`/firms/${firm.id}`);
  await expect(page.getByRole('heading', { name: 'Фирмаи холӣ' })).toBeVisible();
  await sees(page, 'P14');
  await shot(page, '003-AC8');
});

plain('[003-AC10] [003-AC12] search in this firm only, hidden and foreign are P31', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm' });
  await givenProduct(firm.id, { name: 'Равғани офтобпараст', code: '4600' });
  await givenProduct(firm.id, { name: 'Чойи пинҳон', code: '77', hidden: true });
  await givenProduct((await givenAccount({ role: 'firm' })).id, { name: 'Чойи бегона', code: '88' });
  await givenSignedIn(context);
  await page.goto(`/firms/${firm.id}`);
  await find(page, 'РАВҒАН');
  await expect(titles(page)).toHaveText(['Равғани офтобпараст']);
  await find(page, '4600');
  await expect(titles(page)).toHaveText(['Равғани офтобпараст']);
  await shot(page, '003-AC10');
  for (const q of ['Чойи', '77', '88']) {
    await find(page, q);
    await sees(page, 'P31');
    await expect(titles(page)).toHaveCount(0);
  }
  await shot(page, '003-AC12');
});

plain('[003-AC35] a firm that is not there is P40', async ({ page, context }) => {
  const pending = await givenAccount({ role: 'firm', status: 'pending', name: 'Интизори махфӣ' });
  await givenSignedIn(context);
  for (const id of [pending.id, '00000000-0000-0000-0000-000000000000', 'x']) {
    await page.goto(`/firms/${id}`);
    await sees(page, 'P40');
    await expect(page.getByRole('main')).not.toContainText('махфӣ');
  }
  await shot(page, '003-AC35');
});

plain('[003-AC13] a refused camera shows P30, a typed code still finds the product', async ({ page, context }) => {
  const firm = await givenAccount({ role: 'firm' });
  await givenProduct(firm.id, { name: 'Чойи сабз', code: 'AB-1' });
  await givenSignedIn(context);
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new DOMException('', 'NotAllowedError')) } }));
  await page.goto(`/firms/${firm.id}`);
  await button(page, SCAN).click();
  await sees(page, 'P30');
  await shot(page, '003-AC13');
  await find(page, 'AB-1');
  await expect(titles(page)).toHaveText(['Чойи сабз']);
});

const BOX: Shown = { format: 'EAN13', text: '4600682000013' };
test.describe('a code before the camera', () => {
  test.use({ shown: BOX });

  test('[003-AC11] a scanned code opens the product of this firm', async ({ page, context }) => {
    const firm = await givenAccount({ role: 'firm' });
    const product = await givenProduct(firm.id, { name: 'Чойи сабз', code: BOX.text });
    await givenSignedIn(context);
    await page.goto(`/firms/${firm.id}`);
    await button(page, SCAN).click();
    await expect(page).toHaveURL(`/firms/${firm.id}/${product.id}`);
    await expect(page.getByRole('heading', { name: 'Чойи сабз' })).toBeVisible();
    await shot(page, '003-AC11');
  });

  test('[003-AC12] a scanned code of another firm is P31', async ({ page, context }) => {
    const firm = await givenAccount({ role: 'firm' });
    await givenProduct((await givenAccount({ role: 'firm' })).id, { name: 'Моли бегона', code: BOX.text });
    await givenSignedIn(context);
    await page.goto(`/firms/${firm.id}`);
    await button(page, SCAN).click();
    await sees(page, 'P31');
    await expect(page.getByText(text('P31'))).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText('бегона');
  });
});
