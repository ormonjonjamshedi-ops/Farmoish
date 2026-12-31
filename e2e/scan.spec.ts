import { expect, test as plain, type Page } from '@playwright/test';
import { cameraIsOff, cameraIsOn, test, type Shown } from './camera.js';
import { givenAccount, givenProduct, givenSignedIn } from './fixtures.js';
import { button, sees, shot, text } from './helpers.js';

const SCAN = 'Скан кардани код';
const codeField = (page: Page) => page.getByLabel('Коди мол (ихтиёрӣ)', { exact: true });
const BOX: Shown = { format: 'EAN13', text: '4600682000013' };

test.describe('a code before the camera', () => {
  test.use({ shown: BOX });

  test('[002-AC4] scanning in the list opens the own product with this code', async ({ page, context }) => {
    const firm = await givenSignedIn(context, { role: 'firm' });
    const mine = await givenProduct(firm.id, { name: 'Чойи сабз', code: BOX.text });
    await givenProduct(firm.id, { name: 'Дигар', code: '1' });
    await page.goto('/catalogue');
    await button(page, SCAN).click();
    await expect(page).toHaveURL(`/catalogue/${mine.id}`);
    await expect(page.getByLabel('Номи мол')).toHaveValue('Чойи сабз');
    await shot(page, '002-AC4');
  });

  test('[002-AC5] a scanned code that only another firm has shows P31', async ({ page, context }) => {
    await givenSignedIn(context, { role: 'firm' });
    const other = await givenAccount({ role: 'firm' });
    await givenProduct(other.id, { name: 'Моли бегона', code: BOX.text });
    await page.goto('/catalogue');
    await button(page, SCAN).click();
    await sees(page, 'P31');
    await expect(page).toHaveURL('/catalogue');
    await expect(page.getByRole('main')).not.toContainText('бегона');
    await cameraIsOff(page);
    await shot(page, '002-AC5', '-scan');
    // The answer was about the scan, not about the list shown next.
    await button(page, 'Ҷустуҷӯ').click();
    await expect(page.getByText(text('P31'))).toBeHidden();
  });

  test('[002-AC7] the code fills its field, the rest stays, the camera goes off', async ({ page, context }) => {
    await givenSignedIn(context, { role: 'firm' });
    await page.goto('/catalogue/new');
    await page.getByLabel('Номи мол').fill('Чойи сабз');
    await page.getByLabel('Нархи штук, сомонӣ').fill('12,50');
    await codeField(page).fill('кӯҳна');
    await button(page, SCAN).click();
    await expect(codeField(page)).toHaveValue(BOX.text);
    await expect(page.getByLabel('Номи мол')).toHaveValue('Чойи сабз');
    await expect(page.getByLabel('Нархи штук, сомонӣ')).toHaveValue('12,50');
    await expect(page.getByRole('dialog')).toBeHidden();
    await cameraIsOff(page);
    await expect(page).toHaveURL('/catalogue/new');
    await shot(page, '002-AC7');
  });
});

// The text must be what is printed under the lines, because it may also be typed by hand.
for (const shown of [{ format: 'EAN8', text: '96385074' }, { format: 'UPCA', text: '036000291452' }, { format: 'Code128', text: 'AB-1200/x' }, { format: 'QRCode', text: 'Орд-50' }] satisfies Shown[]) {
  test.describe(shown.format, () => {
    test.use({ shown });
    test(`[002-AC7] ${shown.format} is read as it is printed`, async ({ page, context }) => {
      await givenSignedIn(context, { role: 'firm' });
      await page.goto('/catalogue/new');
      await button(page, SCAN).click();
      await expect(codeField(page)).toHaveValue(shown.text);
    });
  });
}

test.describe('nothing before the camera', () => {
  test('[002-AC7] closing the window, Escape and leaving the page switch the camera off', async ({ page, context }) => {
    await givenSignedIn(context, { role: 'firm' });
    await page.goto('/catalogue');
    await button(page, SCAN).click();
    await cameraIsOn(page);
    await expect.poll(() => page.locator('dialog video').evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
    await shot(page, '002-AC7', '-camera');
    await button(page, 'Пӯшидан').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await cameraIsOff(page);
    await expect(page.getByText(text('P30'))).toBeHidden();

    await button(page, SCAN).click();
    await cameraIsOn(page);
    await page.keyboard.press('Escape');
    await cameraIsOff(page);

    await page.getByRole('link', { name: 'Илова кардани мол' }).click();
    await button(page, SCAN).click();
    await cameraIsOn(page);
    await page.goBack();
    await expect(page).toHaveURL('/catalogue');
    await cameraIsOff(page);
  });
});

for (const [why, error] of [['refused', 'NotAllowedError'], ['missing', 'NotFoundError'], ['not offered by the browser', '']] as const) {
  plain(`[002-AC8] a camera that is ${why} shows P30, in the form and in the list`, async ({ page, context }) => {
    const firm = await givenSignedIn(context, { role: 'firm' });
    const product = await givenProduct(firm.id, { name: 'Чойи сабз', code: 'AB-1' });
    await page.addInitScript((name) => {
      const mediaDevices = name ? { getUserMedia: () => Promise.reject(new DOMException('', name)) } : undefined;
      Object.defineProperty(navigator, 'mediaDevices', { value: mediaDevices });
    }, error);
    await page.goto('/catalogue');
    await button(page, SCAN).click();
    await sees(page, 'P30');
    if (error === 'NotAllowedError') await shot(page, '002-AC8', '-list');
    await page.getByRole('searchbox').fill('AB-1');
    await button(page, 'Ҷустуҷӯ').click();
    await expect(page.locator(`a[href="/catalogue/${product.id}"]`)).toBeVisible();

    await page.goto('/catalogue/new');
    await button(page, SCAN).click();
    await sees(page, 'P30');
    if (error === 'NotAllowedError') await shot(page, '002-AC8');
    await codeField(page).fill('4600');
    await expect(codeField(page)).toHaveValue('4600');
  });
}
