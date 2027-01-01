import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { dushanbeDay } from '../src/contracts/product.js';
import { db, givenAccount, givenClaim, givenConfirmed, givenOrder, givenProduct, signIn, type GivenClaim } from './fixtures.js';
import { button, fakeTiles, shot, text } from './helpers.js';

const day = (after: number) => dushanbeDay(new Date(Date.now() + after * 86_400_000));
const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'май', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const shown = (date: string) => { const [, month, d] = date.split('-').map(Number); return `${d} ${MONTHS[month! - 1]}`; };

/** An accepted order of 5 × 120,00 and 2 × 12,50, with the status, the sum and a return as asked. */
async function given(change: { status?: 'accepted' | 'claimed' | 'returned' | 'done'; total?: number; claim?: Omit<GivenClaim, 'answerBy'> & { answerBy?: string } } = {}) {
  const shop = await givenAccount({ name: 'Мағозаи «Наврӯз»' });
  const firm = await givenAccount({ role: 'firm', name: 'Орди Суғд' });
  const flour = await givenProduct(firm.id, { name: 'Орди навъи аъло' });
  const oil = await givenProduct(firm.id, { name: 'Равған 5 л' });
  const order = await givenOrder(shop.id, firm.id, [{ ...flour, quantity: 5, price: 12000 }, { ...oil, quantity: 2, price: 1250 }],
    { status: change.status ?? 'accepted', acceptedOn: day(0), deliveryDay: day(1) });
  if (change.total !== undefined) await db.query('update orders set total = $2 where id = $1', [order.id, change.total]);
  if (change.claim) await givenClaim(order.id, { answerBy: day(3), ...change.claim });
  return { shop, firm, order };
}
type Given = Awaited<ReturnType<typeof given>>;
async function open(context: BrowserContext, page: Page, g: Given, side: 'shop' | 'firm') {
  await context.clearCookies();
  await signIn(context, g[side].id);
  await page.goto(`/orders/${g.order.id}`);
  await expect(button(page, 'Чоп')).toBeEnabled();
}
const main = (page: Page) => page.getByRole('main');
const tag = (page: Page, name: string) => expect(page.locator('.tag', { hasText: name })).toBeVisible();
const goods = (page: Page) => page.getByRole('region', { name: 'Молҳо' });
const back = (page: Page) => page.getByRole('region', { name: 'Возврат' });
const both = async (context: BrowserContext, page: Page, g: Given, look: () => Promise<void>) => {
  for (const side of ['firm', 'shop'] as const) {
    await open(context, page, g, side);
    await look();
  }
};
/** The main list as it stands on the paper: to be seen there, not merely in the page. */
const onPaper = async (page: Page, line: string, sum: string) => {
  await expect(goods(page).getByText(line, { exact: true })).toBeVisible();
  await expect(goods(page).locator('.total')).toBeVisible();
  await expect(goods(page).locator('.total')).toHaveText(`Ҳамагӣ: ${sum}`);
};
const two: Omit<GivenClaim, 'answerBy'> = { lines: [{ place: 0, quantity: 2, reason: 'broken' }, { place: 1, quantity: 2, reason: 'short' }], comment: 'Ду халта дарида' };

test.beforeEach(async ({ page }) => { await fakeTiles(page); });

test('[005-AC1] [005-AC2] whoever confirmed is shown to both', async ({ page, context }) => {
  for (const [side, code, ac] of [['firm', 'P89', '005-AC1'], ['shop', 'P90', '005-AC2']] as const) {
    const g = await given();
    await givenConfirmed(g.order.id, side);
    await both(context, page, g, async () => {
      await expect(main(page)).toContainText(text(code));
      await tag(page, 'Қабул шуд');
    });
    await shot(page, ac, '-note');
  }
});

test('[005-AC3] a done order says so on the page and in the list', async ({ page, context }) => {
  const g = await given({ status: 'done' });
  await both(context, page, g, async () => {
    await tag(page, 'Успешно');
    await page.goto('/orders');
    await tag(page, 'Успешно');
  });
  await shot(page, '005-AC3', '-list');
});

test('[005-AC19] a waiting return: goods, comment, both sums and the last day', async ({ page, context }) => {
  const g = await given({ status: 'claimed', claim: two });
  await both(context, page, g, async () => {
    await tag(page, 'Возврат дархост шуд');
    for (const part of ['Орди навъи аъло', '2 × 120,00 сомонӣ', 'Вайрон', 'Равған 5 л', 'Кам омад', 'Ду халта дарида', 'Маблағи возврат: 265,00 сомонӣ', 'Маблағи боқимонда: 360,00 сомонӣ']) {
      await expect(back(page), part).toContainText(part);
    }
  });
  await expect(main(page)).toContainText(text('P86').replace('{day}', shown(day(3))));
  await shot(page, '005-AC19', '-shop');
  await open(context, page, g, 'firm');
  await expect(main(page)).toContainText(text('P85').replace('{day}', shown(day(3))));
  await shot(page, '005-AC19');
});

test('[005-AC22] [005-AC27] after a part was accepted: the rest above, the returned below, also on paper', async ({ page, context }) => {
  const g = await given({ total: 36000, claim: { ...two, state: 'accepted' } });
  await both(context, page, g, async () => {
    await expect(goods(page)).toContainText('3 × 120,00 сомонӣ');
    await expect(goods(page)).toContainText('Ҳамагӣ: 360,00 сомонӣ');
    await expect(goods(page)).not.toContainText('Равған 5 л');
    await expect(back(page)).toContainText('Равған 5 л');
    await expect(main(page)).toContainText(text('P88'));
  });
  await shot(page, '005-AC22');
  await page.emulateMedia({ media: 'print' });
  await onPaper(page, '3 × 120,00 сомонӣ', '360,00 сомонӣ');
  for (const part of ['Орди навъи аъло', '2 × 120,00 сомонӣ', 'Вайрон', 'Равған 5 л', '2 × 12,50 сомонӣ', 'Кам омад']) await expect(back(page).getByText(part, { exact: true }), part).toBeVisible();
  for (const unit of await back(page).getByText('Штук', { exact: true }).all()) await expect(unit).toBeVisible();
  await expect(back(page).getByText('Штук', { exact: true })).toHaveCount(2);
  await expect(page.getByText('Ду халта дарида')).toBeHidden();
  await expect(page.getByText(text('P88'))).toBeHidden();
  await shot(page, '005-AC27', '-print');
});

test('[005-AC23] [005-AC27] everything accepted: «Возврат», goods and sum as they were', async ({ page, context }) => {
  const g = await given({ status: 'returned', claim: { state: 'accepted', lines: [{ place: 0, quantity: 5 }, { place: 1, quantity: 2 }] } });
  await both(context, page, g, async () => {
    await tag(page, 'Возврат');
    await expect(goods(page)).toContainText('5 × 120,00 сомонӣ');
    await expect(goods(page)).toContainText('Ҳамагӣ: 625,00 сомонӣ');
    await expect(back(page)).toContainText('2 × 12,50 сомонӣ');
  });
  await shot(page, '005-AC23');
  await page.emulateMedia({ media: 'print' });
  await tag(page, 'Возврат');
  await onPaper(page, '5 × 120,00 сомонӣ', '625,00 сомонӣ');
  await expect(back(page).getByText('5 × 120,00 сомонӣ', { exact: true })).toBeVisible();
  await shot(page, '005-AC27', '-all-print');
});

test('[005-AC24] [005-AC41] a waiting or rejected return stays on the page and off the paper', async ({ page, context }) => {
  const waiting = await given({ status: 'claimed', claim: two });
  const rejected = await given({ claim: { ...two, state: 'rejected', answerReason: 'Мол дуруст аст' } });
  await both(context, page, rejected, async () => {
    await expect(main(page)).toContainText(text('P91').replace('{reason}', 'Мол дуруст аст'));
    await expect(goods(page)).toContainText('Ҳамагӣ: 625,00 сомонӣ');
    for (const part of ['2 × 120,00 сомонӣ', 'Вайрон', '2 × 12,50 сомонӣ', 'Кам омад', 'Ду халта дарида']) await expect(back(page), part).toContainText(part);
  });
  await shot(page, '005-AC24');
  for (const g of [waiting, rejected]) {
    await page.emulateMedia({ media: 'screen' });
    await open(context, page, g, 'shop');
    await page.emulateMedia({ media: 'print' });
    await expect(back(page)).toBeHidden();
    await onPaper(page, '5 × 120,00 сомонӣ', '625,00 сомонӣ');
  }
  await shot(page, '005-AC41');
});

test('[005-AC25] [005-AC26] nobody answered in three days: accepted, P87 and P88 on both sides', async ({ page, context }) => {
  const g = await given({ status: 'claimed', claim: { ...two, answerBy: day(-1) } });
  await both(context, page, g, async () => {
    await tag(page, 'Қабул шуд');
    await expect(main(page)).toContainText(text('P87'));
    await expect(main(page)).toContainText(text('P88'));
    await expect(goods(page)).toContainText('Ҳамагӣ: 360,00 сомонӣ');
  });
  await shot(page, '005-AC25');
});

test('[005-AC28] the list alone shows the status and sum after the days passed', async ({ page, context }) => {
  const g = await given({ status: 'claimed', claim: { ...two, answerBy: day(-1) } });
  await signIn(context, g.shop.id);
  await page.goto('/orders');
  await tag(page, 'Қабул шуд');
  await expect(main(page)).toContainText('360,00 сомонӣ');
  await shot(page, '005-AC28');
});
