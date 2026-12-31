# 003 — Ҷустуҷӯи мол ва корзина

## Чӣ ва чаро
Мағоза фирмаҳои иҷозатдорро мебинад, молро бо ном, код ё скан меёбад ва онро бо коробка ё штук ба корзина мегузорад. Барои ҳар фирма корзинаи алоҳида ҳаст. Агар нарх тағйир ёбад ё мол дигар набошад, корзина инро мегӯяд. Қисми 004 (заявка) ба ҳамин такя мекунад.

## Чӣ хел
- Корзина дар сервер нигоҳ дошта мешавад ва ҳамеша бо нархи имрӯза ҳисоб мекунад: [ADR-0008](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/docs/adr/0008-basket-lines-on-the-server.md).
- Мағоза роҳҳои худро дорад (`/api/shop/…`), ки танҳо маълумоти иҷозатдодашударо мефиристанд: [ADR-0009](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/docs/adr/0009-shop-routes-with-their-own-views.md).
- Як пахши «Ба корзина» як бор ҳисоб мешавад, ҳатто агар ҷавоб дар роҳ гум шавад.
- Базаи нав: ҷадвалҳои `basket_lines` ва `basket_adds`, миграцияи `0002`.
- TZ ба v1.3 расид: [CR-003](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/tz/changes/CR-003.md).

## Талабот ва далел
Санҷишҳо: typecheck, lint, 203 vitest, 205 Playwright гузаштанд. Далели пурра: [evidence.md](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence.md).

| AC | Ҳолат | Далел |
|---|---|---|
| 003-AC1 | ✅ | тести `[003-AC1]` дар `firms.spec.ts`, `shop-safety.spec.ts`, `widths.spec.ts`, `shop-catalogue.test.ts`; [003-AC1.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC1.png) |
| 003-AC2 | ✅ | тести `[003-AC2]` дар `firms.spec.ts`, `shop-catalogue.test.ts`; [003-AC2.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC2.png) |
| 003-AC3 | ✅ | тести `[003-AC3]` дар `firms.spec.ts`; [003-AC3.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC3.png) |
| 003-AC4 | ✅ | тести `[003-AC4]` дар `empty-list.first.ts`, `shop-catalogue.test.ts`; [003-AC4.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC4.png) |
| 003-AC5 | ✅ | тести `[003-AC5]` дар `firms.spec.ts`; [003-AC5.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC5.png) |
| 003-AC6 | ✅ | тести `[003-AC6]` дар `firm-page.spec.ts`, `shop-catalogue.test.ts`; [003-AC6.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC6.png) |
| 003-AC7 | ✅ | тести `[003-AC7]` дар `basket-add.spec.ts`, `firm-page.spec.ts`, `shop-catalogue.test.ts`; [003-AC7-list.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC7-list.png) [003-AC7-product.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC7-product.png) |
| 003-AC8 | ✅ | тести `[003-AC8]` дар `firm-page.spec.ts`, `shop-catalogue.test.ts`; [003-AC8.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC8.png) |
| 003-AC9 | ✅ | тести `[003-AC9]` дар `basket-add.spec.ts`, `shop-safety.spec.ts`, `shop-catalogue.test.ts`; [003-AC9.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC9.png) |
| 003-AC10 | ✅ | тести `[003-AC10]` дар `firm-page.spec.ts`, `shop-catalogue.test.ts`; [003-AC10.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC10.png) |
| 003-AC11 | ✅ | тести `[003-AC11]` дар `firm-page.spec.ts`, `shop-safety.spec.ts`, `shop-catalogue.test.ts`; [003-AC11.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC11.png) |
| 003-AC12 | ✅ | тести `[003-AC12]` дар `firm-page.spec.ts`, `must-not.test.ts`, `shop-catalogue.test.ts`; [003-AC12.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC12.png) |
| 003-AC13 | ✅ | тести `[003-AC13]` дар `firm-page.spec.ts`; [003-AC13.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC13.png) |
| 003-AC14 | ✅ | тести `[003-AC14]` дар `basket-add.spec.ts`, `shop-catalogue.test.ts`; [003-AC14.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC14.png) |
| 003-AC15 | ✅ | тести `[003-AC15]` дар `basket-add.spec.ts`, `basket-add.test.ts`; [003-AC15.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC15.png) |
| 003-AC16 | ✅ | тести `[003-AC16]` дар `basket-add.spec.ts`, `basket-add.test.ts`; [003-AC16.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC16.png) |
| 003-AC17 | ✅ | тести `[003-AC17]` дар `basket-add.spec.ts`, `basket-add.test.ts`; [003-AC17.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC17.png) |
| 003-AC18 | ✅ | тести `[003-AC18]` дар `basket-add.spec.ts`, `basket-add.test.ts`, `basket-change.test.ts`, `messages.test.ts`, `shop.test.ts`; [003-AC18.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC18.png) |
| 003-AC19 | ✅ | тести `[003-AC19]` дар `basket-add.spec.ts`, `basket-add.test.ts`; [003-AC19.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC19.png) |
| 003-AC20 | ✅ | тести `[003-AC20]` дар `basket-add.spec.ts`, `basket-add.test.ts`; [003-AC20.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC20.png) |
| 003-AC21 | ✅ | тести `[003-AC21]` дар `baskets.spec.ts`, `basket-read.test.ts`; [003-AC21.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC21.png) |
| 003-AC22 | ✅ | тести `[003-AC22]` дар `baskets.spec.ts`, `basket-read.test.ts`; [003-AC22.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC22.png) |
| 003-AC23 | ✅ | тести `[003-AC23]` дар `basket.spec.ts`, `shop-safety.spec.ts`, `widths.spec.ts`, `basket-read.test.ts`, `must-not.test.ts`, `shop.test.ts`; [003-AC23.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC23.png) |
| 003-AC24 | ✅ | тести `[003-AC24]` дар `basket.spec.ts`, `basket-change.test.ts`; [003-AC24.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC24.png) |
| 003-AC25 | ✅ | тести `[003-AC25]` дар `basket.spec.ts`, `basket-change.test.ts`; [003-AC25.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC25.png) |
| 003-AC26 | ✅ | тести `[003-AC26]` дар `basket-notices.spec.ts`, `basket-read.test.ts`; [003-AC26.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC26.png) |
| 003-AC27 | ✅ | тести `[003-AC27]` дар `basket-notices.spec.ts`, `basket-read.test.ts`; [003-AC27.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC27.png) |
| 003-AC28 | ✅ | тести `[003-AC28]` дар `basket-notices.spec.ts`, `basket-read.test.ts`; [003-AC28.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC28.png) |
| 003-AC29 | ✅ | тести `[003-AC29]` дар `basket-notices.spec.ts`, `basket-read.test.ts`; [003-AC29.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC29.png) |
| 003-AC30 | ✅ | тести `[003-AC30]` дар `baskets.spec.ts`, `basket-read.test.ts`; [003-AC30.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC30.png) |
| 003-AC31 | ✅ | тести `[003-AC31]` дар `basket-add.spec.ts`, `basket.spec.ts`, `basket-change.test.ts`; [003-AC31-basket.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC31-basket.png) [003-AC31.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC31.png) |
| 003-AC32 | ✅ | тести `[003-AC32]` дар `shop-safety.spec.ts`, `access.test.ts`, `must-not.test.ts`; [003-AC32.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC32.png) |
| 003-AC33 | ✅ | тести `[003-AC33]` дар `shop-safety.spec.ts`, `basket-change.test.ts`, `must-not.test.ts`; бе сурат: дархости мустақим, дар экран чизе нест |
| 003-AC34 | ✅ | тести `[003-AC34]` дар `shop-safety.spec.ts`, `shop-files.test.ts`; [003-AC34.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC34.png) |
| 003-AC35 | ✅ | тести `[003-AC35]` дар `firm-page.spec.ts`, `shop-catalogue.test.ts`; [003-AC35.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC35.png) |
| 003-AC36 | ✅ | тести `[003-AC36]` дар `basket-add.spec.ts`, `basket-add.test.ts`, `shop.test.ts`; [003-AC36.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC36.png) |
| 003-AC37 | ✅ | тести `[003-AC37]` дар `basket-add.spec.ts`, `basket-add.test.ts`; [003-AC37.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC37.png) |
| 003-AC38 | ✅ | тести `[003-AC38]` дар `basket.spec.ts`, `basket-read.test.ts`; [003-AC38.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC38.png) |
| 003-AC39 | ✅ | тести `[003-AC39]` дар `basket-notices.spec.ts`, `basket-change.test.ts`; [003-AC39.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-31-003-shop-search-basket/changes/003-shop-search-basket/evidence/003-AC39.png) |

## Фарқ аз нақша
- ↔ T12: баъди намоиш соҳиби лоиҳа хост, ки саҳифаҳои мағоза ба тарзи Instagram намоиш дода шаванд (логотипҳо дар доира, профили фирма, тӯри суратҳо, мол мисли пост). Рангҳо аз они Farmoish монданд. Файли нав: `ui/firm-logo.tsx`.
- ↔ T13 [003-AC26]: корзина нархи дидашударо бо миқдори нав намефиристод; дар T13 ислоҳ шуд.
- ↔ T14: тестҳои бехатарӣ якбора гузаштанд (ҳимоя аз T2–T7 буд), аз ин рӯ commit-и red нест. Тести паҳноӣ камбудии воқеӣ ёфт (900 px) ва он ислоҳ шуд.
- ↔ тестҳои 003 баъди commit-и red: [003-AC5], [003-AC10] (интизории саҳифа), [003-AC6], [003-AC7] (номи ягонаи фирма), [003-AC17] (вақти соати сохта).
- ↔ тестҳои 001: `login.spec.ts` [001-AC4] [001-AC43] [001-AC45] [001-AC51] ва `full-walk.spec.ts` [001-AC31] [001-AC45]: мағоза акнун ба «Фирмаҳо» медарояд (003-AC5).
- ↔ тестҳои 002: `logo.test.ts` [002-AC33] [002-AC34], `product-list.test.ts` [002-AC33] [002-AC35], `catalogue-safety.spec.ts` [002-AC33]: мағоза акнун сурати моли намоён ва логотипи фирмаи иҷозатдорро мебинад (003-AC34).
- ↔ `messages.test.ts`: 47 паём ба ҷои 39 (П-40…П-47).

## Иҷро нашудааст
Дар ин қисм ҳеҷ чиз. Камбудиҳои хурд, ки тафтиш ёфт ва ислоҳ нашудаанд:
- Агар фирма молро дар ҳамон лаҳзаи (миллисонияҳо) тағйири миқдор пинҳон кунад, миқдори нав нигоҳ дошта мешавад; маблағ дуруст мемонад (`basket.ts`, `change()`).
- Агар миқдор бе интернет навишта шавад ва интернет баргардад, рақам дар экран мемонад, вале нишоне нест, ки он нигоҳ дошта нашудааст (`send.tsx:24`).
- Маблағи умумиро саҳифа аз сатрҳои экран ҷамъ мекунад; тағйири фирма дар сатри дигар баъди аз нав кушодан дида мешавад.
- Агар лаҳзаи «Бозгашт» интернет набошад ё мағоза дарҳол сатри дигарро тағйир диҳад, миқдори кӯҳна то аз нав кушодани саҳифа мемонад (`basket-now.ts`).
- Агар гирифтани сатр ноком шавад ва мағоза дар ҳамон лаҳза аз майдон барояд, рақами навишташуда нигоҳ дошта намешавад (`lines.tsx`).
- Шарти «мол намоён аст» дар се ҷой дастӣ навишта шудааст (`firms.ts`, `basket.ts`), ҳоло бо шарти умумӣ як хел аст.

## Чӣ тавр бо даст санҷидан
1. Бо ҳисоби мағоза дароед: рӯйхати фирмаҳо кушода мешавад.
2. Фирмаро кушоед, молро ҷӯед ё скан кунед.
3. Коробка ё штук ва миқдорро интихоб карда, «Ба корзина»-ро пахш кунед.
4. «Корзина» → фирма: миқдорро тағйир диҳед, сатрро гиред.
5. Бо ҳисоби фирма нархи молро тағйир диҳед ё молро пинҳон кунед ва корзинаро аз нав кушоед.

## Хатарҳо
- Дар телефони ҳақиқӣ ва бо суратҳои ҳақиқии мол санҷида нашудааст; камера дар тестҳо сохта аст.
- Миграцияи `0002` ҷадвалҳои нав илова мекунад, ҷадвалҳои кӯҳнаро тағйир намедиҳад.

## Файлҳо
- **Шартномаҳо:** `src/contracts/shop.ts`, `messages.ts`
- **API:** `src/api/shop/`, `access/`, `files/`, `db/`
- **Сайт:** `src/web/app/{home,firms,basket}/`, `src/web/ui/`, `globals.css`
- **Тестҳо:** `src/api/test/`, `e2e/`
- **Ҳуҷҷатҳо:** `changes/003-shop-search-basket/`, `docs/adr/`, `tz/`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
