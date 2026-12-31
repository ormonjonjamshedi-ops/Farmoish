# 002 — Каталоги фирма ва логотип

## Чӣ ва чаро
Фирма молҳояшро бо сурат, ном, код ва нарх мегузорад, меҷӯяд ё скан мекунад, тағйир медиҳад, тахфиф мегузорад, пинҳон ё нест мекунад. Дар профил логотип мегузорад. Админ логотип ва каталоги фирмаро мебинад, вале тағйир дода наметавонад. Қисми 003 (каталог барои мағоза) ба ҳамин такя мекунад.

## Чӣ хел
- Нархҳо бо дирами бутун нигоҳ дошта мешаванд: [ADR-0005](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/docs/adr/0005-money-in-whole-dirams.md).
- Сурат аз нав ба WebP дар ду андоза табдил меёбад: [ADR-0006](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/docs/adr/0006-product-pictures-are-reencoded.md).
- Код дар худи браузер бо `zxing-wasm` хонда мешавад, сурати камера ба сервер намеравад: [ADR-0007](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/docs/adr/0007-barcode-reading-with-zxing-wasm.md).
- Рӯзи охири тахфифро сервер бо вақти Душанбе месанҷад.
- Базаи нав: ҷадвали `products`, миграцияи `0001`.

## Талабот ва далел
Санҷишҳо: typecheck, lint, 155 vitest, 159 Playwright гузаштанд. Далели пурра: [evidence.md](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence.md).

| AC | Ҳолат | Далел |
|---|---|---|
| 002-AC1 | ✅ | тести `[002-AC1]` дар `product-list.test.ts`, `catalogue-safety.spec.ts`, `catalogue.spec.ts`, `widths.spec.ts`; [002-AC1-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC1-computer.png) [002-AC1.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC1.png) |
| 002-AC2 | ✅ | тести `[002-AC2]` дар `catalogue.spec.ts`; [002-AC2.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC2.png) |
| 002-AC3 | ✅ | тести `[002-AC3]` дар `product-list.test.ts`, `catalogue.spec.ts`; [002-AC3.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC3.png) |
| 002-AC4 | ✅ | тести `[002-AC4]` дар `product-list.test.ts`, `scan.spec.ts`; [002-AC4.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC4.png); скан бо камераи сохтаи Chrome санҷида шуд, телефони ҳақиқӣ не — қабули соҳиби лоиҳа 2026-12-31 |
| 002-AC5 | ✅ | тести `[002-AC5]` дар `product-list.test.ts`, `catalogue.spec.ts`, `scan.spec.ts`; [002-AC5-scan.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC5-scan.png) [002-AC5.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC5.png) |
| 002-AC6 | ✅ | тести `[002-AC6]` дар `product-add.test.ts`, `product-form.spec.ts`; [002-AC6-form-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC6-form-computer.png) [002-AC6-form.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC6-form.png) |
| 002-AC7 | ✅ | тести `[002-AC7]` дар `catalogue-safety.spec.ts`, `scan.spec.ts`; [002-AC7-camera.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC7-camera.png) [002-AC7.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC7.png); скан бо камераи сохтаи Chrome санҷида шуд, телефони ҳақиқӣ не — қабули соҳиби лоиҳа 2026-12-31 |
| 002-AC8 | ✅ | тести `[002-AC8]` дар `scan.spec.ts`; [002-AC8-list.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC8-list.png) [002-AC8.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC8.png) |
| 002-AC9 | ✅ | тести `[002-AC9]` дар `admin-catalogue.test.ts`, `product-edit.test.ts`, `product-page.spec.ts`; [002-AC9-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC9-computer.png) [002-AC9.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC9.png) |
| 002-AC10 | ✅ | тести `[002-AC10]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC10.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC10.png) |
| 002-AC11 | ✅ | тести `[002-AC11]` дар `pictures.test.ts`, `product-add.test.ts`, `product-form.spec.ts`; [002-AC11.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC11.png) |
| 002-AC12 | ✅ | тести `[002-AC12]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC12.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC12.png) |
| 002-AC13 | ✅ | тести `[002-AC13]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC13.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC13.png) |
| 002-AC14 | ✅ | тести `[002-AC14]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC14.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC14.png) |
| 002-AC15 | ✅ | тести `[002-AC15]` дар `must-not.test.ts`, `product-add.test.ts`, `product-edit.test.ts`, `product-form.spec.ts`; [002-AC15.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC15.png) |
| 002-AC16 | ✅ | тести `[002-AC16]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC16.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC16.png) |
| 002-AC17 | ✅ | тести `[002-AC17]` дар `product-add.test.ts`, `product-edit.test.ts`, `product-form.spec.ts`, `product-page.spec.ts`; [002-AC17.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC17.png); истисно: агар даромад тамом шуда бошад, 001-AC52 пеш меистад ва форма намемонад — қабули соҳиби лоиҳа 2026-12-31 |
| 002-AC18 | ✅ | тести `[002-AC18]` дар `product-add.test.ts`, `discount.spec.ts`; [002-AC18-form.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC18-form.png) [002-AC18.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC18.png) |
| 002-AC19 | ✅ | тести `[002-AC19]` дар `product-list.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC19.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC19.png) |
| 002-AC20 | ✅ | тести `[002-AC20]` дар `product-edit.test.ts`, `discount.spec.ts`; [002-AC20.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC20.png) |
| 002-AC21 | ✅ | тести `[002-AC21]` дар `product-add.test.ts`, `product-edit.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC21.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC21.png) |
| 002-AC22 | ✅ | тести `[002-AC22]` дар `product-add.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC22.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC22.png) |
| 002-AC23 | ✅ | тести `[002-AC23]` дар `product-add.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC23.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC23.png) |
| 002-AC24 | ✅ | тести `[002-AC24]` дар `product-state.test.ts`, `product-page.spec.ts`; [002-AC24.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC24.png) |
| 002-AC25 | ✅ | тести `[002-AC25]` дар `product-state.test.ts`, `product-page.spec.ts`; [002-AC25.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC25.png) |
| 002-AC26 | ✅ | тести `[002-AC26]` дар `product-page.spec.ts`; [002-AC26.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC26.png) |
| 002-AC27 | ✅ | тести `[002-AC27]` дар `product-state.test.ts`, `product-page.spec.ts`; [002-AC27.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC27.png) |
| 002-AC28 | ✅ | тести `[002-AC28]` дар `logo.test.ts`, `logo-of-firm.spec.ts`; [002-AC28-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC28-computer.png) [002-AC28.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC28.png) |
| 002-AC29 | ✅ | тести `[002-AC29]` дар `logo.test.ts`, `logo-of-firm.spec.ts`; [002-AC29.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC29.png) |
| 002-AC30 | ✅ | тести `[002-AC30]` дар `logo.test.ts`, `admin-catalogue.spec.ts`; [002-AC30.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC30.png) |
| 002-AC31 | ✅ | тести `[002-AC31]` дар `admin-catalogue.test.ts`, `admin-catalogue.spec.ts`, `catalogue-safety.spec.ts`, `widths.spec.ts`; [002-AC31-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC31-computer.png) [002-AC31.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC31.png) |
| 002-AC32 | ✅ | тести `[002-AC32]` дар `admin-catalogue.test.ts`, `admin-catalogue.spec.ts`; [002-AC32.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC32.png) |
| 002-AC33 | ✅ | тести `[002-AC33]` дар `logo.test.ts`, `must-not.test.ts`, `pictures.test.ts`, `product-list.test.ts`, `catalogue-safety.spec.ts`; [002-AC33.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC33.png) |
| 002-AC34 | ✅ | тести `[002-AC34]` дар `access.test.ts`, `admin-catalogue.test.ts`, `logo.test.ts`, `product-state.test.ts`; сатҳи API (бе экран): манъ кардан аз ҷониби сервер |
| 002-AC35 | ✅ | тести `[002-AC35]` дар `product-edit.test.ts`, `product-list.test.ts`, `product-state.test.ts`, `product-page.spec.ts`; [002-AC35.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC35.png) |
| 002-AC36 | ✅ | тести `[002-AC36]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC36.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC36.png) |
| 002-AC37 | ✅ | тести `[002-AC37]` дар `product-add.test.ts`, `product-form.spec.ts`; пахши дубора: натиҷа дар база санҷида мешавад |
| 002-AC38 | ✅ | тести `[002-AC38]` дар `product-add.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC38.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC38.png) |
| 002-AC39 | ✅ | тести `[002-AC39]` дар `product-edit.test.ts`, `discount.spec.ts`; [002-AC39.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-30-002-firm-catalogue/changes/archive/002-firm-catalogue/evidence/002-AC39.png) |

## Фарқ аз нақша ва иҷронашуда
- Файлҳои дар нақша буда `ui/form.ts` ва `lib/products.ts` лозим нашуданд; `loading.tsx` илова шуд.
- Барнома UPC-A-ро бо сифри зиёдатӣ мехонд; ҳоло он мисли навиштаи қуттӣ 12 рақам аст.
- Скан дар телефони ҳақиқӣ санҷида нашуд (AC4, AC7): соҳиби лоиҳа далелро бо камераи сохта қабул кард.
- Агар даромад тамом шуда бошад, маълумоти форма гум мешавад (AC17): соҳиби лоиҳа инро ҳамчун истисно қабул кард.

## Чӣ хел дастӣ санҷидан
1. `npm install`, баъд `npm run dev`, ва `http://localhost:3000`-ро кушоед.
2. Ҳамчун фирма дароед, «Каталог» → «Илова кардани мол», сурат, ном ва нархро нависед, нигоҳ доред.
3. Молро кушоед: тахфиф гузоред, пинҳон кунед, нест кунед.
4. Дар рӯйхат тугмаи сканро пахш кунед ва кодро ба камера нишон диҳед.
5. Дар «Профил» логотип гузоред. Ҳамчун админ фирмаро кушоед ва «Каталог»-ро пахш кунед.

## Хатарҳо
- Камера дар телефон танҳо бо HTTPS кор мекунад. Пеш аз кушодани сайт 10–20 қуттии ҳақиқиро скан кунед.
- Вобастагии нав: `zxing-wasm` 3.1.9 (тақрибан 1 МБ, танҳо ҳангоми кушодани скан бор мешавад).

## Файлҳо
- Қоидаҳо ва паёмҳо: `src/contracts/product.ts`, `messages.ts`
- Сервер: `src/api/products/`, `src/api/files/`, `src/api/me/logo.ts`, `src/api/db/`
- Экранҳо: `src/web/app/catalogue/`, `src/web/app/profile/`, `src/web/app/admin/`, `src/web/ui/scanner.tsx`
- Санҷишҳо: `src/api/test/`, `e2e/`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
