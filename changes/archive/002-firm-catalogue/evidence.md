---
status: done
change: "002"
---

# 002 — Evidence

Санҷиш 2026-12-31: typecheck, lint, 155 тести vitest, 159 тести Playwright (Chrome-и насбшуда, сайти build-шуда) — ҳама гузаштанд.
`commands` дар `workflow.config.json` холӣ аст, бинобар ин скриптҳои `package.json` иҷро шуданд. Суратҳоро тестҳои Playwright мегиранд.

## Evidence
<!-- Status cell starts with ✅ (proven), ⚠️ (done, not verified) or ❌ (not done). -->
| AC | Status | Evidence |
|---|---|---|
| 002-AC1 | ✅ | тести `[002-AC1]` дар `product-list.test.ts`, `catalogue-safety.spec.ts`, `catalogue.spec.ts`, `widths.spec.ts`; [002-AC1-computer.png](evidence/002-AC1-computer.png) [002-AC1.png](evidence/002-AC1.png) |
| 002-AC2 | ✅ | тести `[002-AC2]` дар `catalogue.spec.ts`; [002-AC2.png](evidence/002-AC2.png) |
| 002-AC3 | ✅ | тести `[002-AC3]` дар `product-list.test.ts`, `catalogue.spec.ts`; [002-AC3.png](evidence/002-AC3.png) |
| 002-AC4 | ✅ | тести `[002-AC4]` дар `product-list.test.ts`, `scan.spec.ts`; [002-AC4.png](evidence/002-AC4.png); скан бо камераи сохтаи Chrome санҷида шуд, телефони ҳақиқӣ не — қабули соҳиби лоиҳа 2026-12-31 |
| 002-AC5 | ✅ | тести `[002-AC5]` дар `product-list.test.ts`, `catalogue.spec.ts`, `scan.spec.ts`; [002-AC5-scan.png](evidence/002-AC5-scan.png) [002-AC5.png](evidence/002-AC5.png) |
| 002-AC6 | ✅ | тести `[002-AC6]` дар `product-add.test.ts`, `product-form.spec.ts`; [002-AC6-form-computer.png](evidence/002-AC6-form-computer.png) [002-AC6-form.png](evidence/002-AC6-form.png) |
| 002-AC7 | ✅ | тести `[002-AC7]` дар `catalogue-safety.spec.ts`, `scan.spec.ts`; [002-AC7-camera.png](evidence/002-AC7-camera.png) [002-AC7.png](evidence/002-AC7.png); скан бо камераи сохтаи Chrome санҷида шуд, телефони ҳақиқӣ не — қабули соҳиби лоиҳа 2026-12-31 |
| 002-AC8 | ✅ | тести `[002-AC8]` дар `scan.spec.ts`; [002-AC8-list.png](evidence/002-AC8-list.png) [002-AC8.png](evidence/002-AC8.png) |
| 002-AC9 | ✅ | тести `[002-AC9]` дар `admin-catalogue.test.ts`, `product-edit.test.ts`, `product-page.spec.ts`; [002-AC9-computer.png](evidence/002-AC9-computer.png) [002-AC9.png](evidence/002-AC9.png) |
| 002-AC10 | ✅ | тести `[002-AC10]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC10.png](evidence/002-AC10.png) |
| 002-AC11 | ✅ | тести `[002-AC11]` дар `pictures.test.ts`, `product-add.test.ts`, `product-form.spec.ts`; [002-AC11.png](evidence/002-AC11.png) |
| 002-AC12 | ✅ | тести `[002-AC12]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC12.png](evidence/002-AC12.png) |
| 002-AC13 | ✅ | тести `[002-AC13]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC13.png](evidence/002-AC13.png) |
| 002-AC14 | ✅ | тести `[002-AC14]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC14.png](evidence/002-AC14.png) |
| 002-AC15 | ✅ | тести `[002-AC15]` дар `must-not.test.ts`, `product-add.test.ts`, `product-edit.test.ts`, `product-form.spec.ts`; [002-AC15.png](evidence/002-AC15.png) |
| 002-AC16 | ✅ | тести `[002-AC16]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC16.png](evidence/002-AC16.png) |
| 002-AC17 | ✅ | тести `[002-AC17]` дар `product-add.test.ts`, `product-edit.test.ts`, `product-form.spec.ts`, `product-page.spec.ts`; [002-AC17.png](evidence/002-AC17.png); истисно: агар даромад тамом шуда бошад, 001-AC52 пеш меистад ва форма намемонад — қабули соҳиби лоиҳа 2026-12-31 |
| 002-AC18 | ✅ | тести `[002-AC18]` дар `product-add.test.ts`, `discount.spec.ts`; [002-AC18-form.png](evidence/002-AC18-form.png) [002-AC18.png](evidence/002-AC18.png) |
| 002-AC19 | ✅ | тести `[002-AC19]` дар `product-list.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC19.png](evidence/002-AC19.png) |
| 002-AC20 | ✅ | тести `[002-AC20]` дар `product-edit.test.ts`, `discount.spec.ts`; [002-AC20.png](evidence/002-AC20.png) |
| 002-AC21 | ✅ | тести `[002-AC21]` дар `product-add.test.ts`, `product-edit.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC21.png](evidence/002-AC21.png) |
| 002-AC22 | ✅ | тести `[002-AC22]` дар `product-add.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC22.png](evidence/002-AC22.png) |
| 002-AC23 | ✅ | тести `[002-AC23]` дар `product-add.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC23.png](evidence/002-AC23.png) |
| 002-AC24 | ✅ | тести `[002-AC24]` дар `product-state.test.ts`, `product-page.spec.ts`; [002-AC24.png](evidence/002-AC24.png) |
| 002-AC25 | ✅ | тести `[002-AC25]` дар `product-state.test.ts`, `product-page.spec.ts`; [002-AC25.png](evidence/002-AC25.png) |
| 002-AC26 | ✅ | тести `[002-AC26]` дар `product-page.spec.ts`; [002-AC26.png](evidence/002-AC26.png) |
| 002-AC27 | ✅ | тести `[002-AC27]` дар `product-state.test.ts`, `product-page.spec.ts`; [002-AC27.png](evidence/002-AC27.png) |
| 002-AC28 | ✅ | тести `[002-AC28]` дар `logo.test.ts`, `logo-of-firm.spec.ts`; [002-AC28-computer.png](evidence/002-AC28-computer.png) [002-AC28.png](evidence/002-AC28.png) |
| 002-AC29 | ✅ | тести `[002-AC29]` дар `logo.test.ts`, `logo-of-firm.spec.ts`; [002-AC29.png](evidence/002-AC29.png) |
| 002-AC30 | ✅ | тести `[002-AC30]` дар `logo.test.ts`, `admin-catalogue.spec.ts`; [002-AC30.png](evidence/002-AC30.png) |
| 002-AC31 | ✅ | тести `[002-AC31]` дар `admin-catalogue.test.ts`, `admin-catalogue.spec.ts`, `catalogue-safety.spec.ts`, `widths.spec.ts`; [002-AC31-computer.png](evidence/002-AC31-computer.png) [002-AC31.png](evidence/002-AC31.png) |
| 002-AC32 | ✅ | тести `[002-AC32]` дар `admin-catalogue.test.ts`, `admin-catalogue.spec.ts`; [002-AC32.png](evidence/002-AC32.png) |
| 002-AC33 | ✅ | тести `[002-AC33]` дар `logo.test.ts`, `must-not.test.ts`, `pictures.test.ts`, `product-list.test.ts`, `catalogue-safety.spec.ts`; [002-AC33.png](evidence/002-AC33.png) |
| 002-AC34 | ✅ | тести `[002-AC34]` дар `access.test.ts`, `admin-catalogue.test.ts`, `logo.test.ts`, `product-state.test.ts`; сатҳи API (бе экран): манъ кардан аз ҷониби сервер |
| 002-AC35 | ✅ | тести `[002-AC35]` дар `product-edit.test.ts`, `product-list.test.ts`, `product-state.test.ts`, `product-page.spec.ts`; [002-AC35.png](evidence/002-AC35.png) |
| 002-AC36 | ✅ | тести `[002-AC36]` дар `product-add.test.ts`, `product.test.ts`, `product-form.spec.ts`; [002-AC36.png](evidence/002-AC36.png) |
| 002-AC37 | ✅ | тести `[002-AC37]` дар `product-add.test.ts`, `product-form.spec.ts`; пахши дубора: натиҷа дар база санҷида мешавад |
| 002-AC38 | ✅ | тести `[002-AC38]` дар `product-add.test.ts`, `product.test.ts`, `discount.spec.ts`; [002-AC38.png](evidence/002-AC38.png) |
| 002-AC39 | ✅ | тести `[002-AC39]` дар `product-edit.test.ts`, `discount.spec.ts`; [002-AC39.png](evidence/002-AC39.png) |

## Checks
- [x] typecheck
- [x] lint
- [x] tests
- [x] review (gate 4)

## Review (gate 4)
Чор баррасӣ (AC, бехатарӣ, стандартҳо, тестҳо) 2026-12-31. Ислоҳ шуд, аввал бо тести сурх:
- Агар сурати пешина аз диск нест карда нашавад, сурати нав гум мешуд (AC9, AC27, AC28).
- Формаи пеш аз нисфи шаб кушодашуда баъди тамом шудани тахфиф нигоҳ дошта намешуд (AC39).
- П-31 баъди скан болои рӯйхати пурра мемонд (AC5).

Баррасии панҷум танҳо ин ислоҳҳоро дид ва ҳар серо тасдиқ кард; ёфтаи манъкунанда нест.

Ихтиёрӣ, ислоҳ нашуд:
- Агар як дастгоҳ молро дар ҳамон лаҳзаи нигоҳ доштани дастгоҳи дигар нест кунад, ҷавоб П-26 нест, балки «шуд» аст (`products.service.ts`, `save`).
- Агар ҷавоби нигоҳдорӣ баъди нисфи шаб гум шавад, такрори он метавонад П-36 диҳад, то фирма «Гирифтани тахфиф»-ро пахш кунад (`products.service.ts:35`).
- Дар интернети суст ҷавоби дери скан метавонад баъди ҷустуҷӯи нав пайдо шавад; хатои П-28-и скан ҳам то пахши «Аз нав» мемонад (`search.tsx:32,38`).
- Сурати аз 100 миллион пиксел калон, ҳатто то 10 МБ, бо П-12 рад мешавад (`pictures.ts:11`).
- Тести `admin-catalogue.test.ts` барои сурат танҳо «на 403»-ро месанҷад.
- Дар тестҳои браузер минтақаи вақт муқаррар нашудааст.
- Суратҳои AC6 ва AC9 формаи пуркардаро нишон медиҳанд, на натиҷаи нигоҳдоштаро.

## Changed tests
- ↔ changed test [001-AC49]: дар ҷавоби `/api/me` барои фирма `logo` илова шуд (delta-и spec).
- ↔ changed test [002-AC1] [002-AC28] [002-AC30] [002-AC31]: танҳо номи фирмаи санҷишӣ иваз шуд, чунки он ба тести 001-AC27 халал мерасонд.
- ↔ changed test [002-AC4] [002-AC12] [002-AC14] [002-AC16] [002-AC33] [002-AC36]: сурати экран ва тасдиқи нарх илова шуд; ягон тасдиқ суст нашуд.
- ↔ [002-AC34] [002-AC35] ва тестҳои T16: пеш аз код гузаштанд, чунки қоидаҳои қисмҳои пешина онҳоро аллакай мепӯшонданд.

## Not done
- nothing

## Қарорҳои соҳиби лоиҳа (2026-12-31)
- AC4, AC7: далел бо камераи сохта қабул шуд. Пеш аз кушодани сайт, вақте HTTPS мешавад, 10–20 қуттии ҳақиқӣ бо телефон скан карда мешавад.
- AC17: агар даромад ҳангоми пур кардани форма тамом шавад, даромади нав талаб мешавад ва маълумоти форма намемонад.

## Unsure about
- Коди UPC-E дароз карда хонда мешавад ва бо 8 рақами дастӣ навишта мувофиқ намеояд.
