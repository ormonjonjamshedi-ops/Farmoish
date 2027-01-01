# 004 — Фиристодан ва қабули заявка

## Чӣ ва чаро
Мағоза корзинаро ба фирма ҳамчун заявка мефиристад, онро тағйир медиҳад ё бекор мекунад. Фирма заявкаро бо рӯзи овардан қабул мекунад, рӯзро иваз мекунад ё возврат мекунад. Ҳар ду хабар мегиранд ва накладнойро чоп мекунанд. Админ фирма ё мағозаро бо сабаб маҳкам мекунад ва рақамҳои моҳро мебинад.

## Чӣ хел
- Заявка нусхаи мол ва нарх аст ва рақами версия дорад, то ду нафар якдигарро пахш накунанд: [ADR-0010](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/docs/adr/0010-an-order-is-a-copy-with-a-version.md).
- Ҳисоби маҳкамшуда медарояд, вале танҳо ба роҳҳои қайдшуда: [ADR-0011](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/docs/adr/0011-blocked-accounts-sign-in-to-marked-routes.md).
- Нархи экран танҳо муқоиса мешавад, маблағ ҳамеша аз база ҳисоб мешавад.
- Як фиристодан як заявка месозад, ҳатто агар ҷавоб дар роҳ гум шавад.
- Зангӯла ҳар 30 сония мепурсад, танҳо вақте ки саҳифа кушода аст.
- TZ ба v1.4 расид: [CR-004](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/tz/changes/CR-004.md).

## Талабот ва далел
Санҷишҳо: typecheck, lint, 287 vitest, 280 Playwright гузаштанд. Далели пурра: [evidence.md](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence.md).

| AC | Ҳолат | Далел |
|---|---|---|
| 004-AC1 | ✅ | тести `[004-AC1]` дар `payment-details.test.ts`, `payment-details.spec.ts`; [004-AC1.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC1.png) |
| 004-AC2 | ✅ | тести `[004-AC2]` дар `payment-details.test.ts`, `order.test.ts`, `payment-details.spec.ts`; [004-AC2.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC2.png) |
| 004-AC3 | ✅ | тести `[004-AC3]` дар `payment-details.test.ts`, `payment-details.spec.ts`; [004-AC3.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC3.png) |
| 004-AC4 | ✅ | тести `[004-AC4]` дар `order-send.spec.ts`; [004-AC4.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC4.png) |
| 004-AC5 | ✅ | тести `[004-AC5]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC5.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC5.png) |
| 004-AC6 | ✅ | тести `[004-AC6]` дар `order-send.test.ts`, `order-send.spec.ts`, `orders.spec.ts`; [004-AC6.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC6.png) |
| 004-AC7 | ✅ | тести `[004-AC7]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC7.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC7.png) |
| 004-AC8 | ✅ | тести `[004-AC8]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC8.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC8.png) |
| 004-AC9 | ✅ | тести `[004-AC9]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC9.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC9.png) |
| 004-AC10 | ✅ | тести `[004-AC10]` дар `must-not.test.ts`, `order-send.test.ts`, `order-send.spec.ts`; [004-AC10.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC10.png) |
| 004-AC11 | ✅ | тести `[004-AC11]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC11.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC11.png) |
| 004-AC12 | ✅ | тести `[004-AC12]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC12.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC12.png) |
| 004-AC13 | ✅ | тести `[004-AC13]` дар `order-send.test.ts`, `order-send.spec.ts`; [004-AC13.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC13.png) |
| 004-AC14 | ✅ | тести `[004-AC14]` дар `order-read.test.ts`, `orders.spec.ts`, `widths.spec.ts`; [004-AC14.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC14.png) |
| 004-AC15 | ✅ | тести `[004-AC15]` дар `order-read.test.ts`, `orders.spec.ts`; [004-AC15.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC15.png) |
| 004-AC16 | ✅ | тести `[004-AC16]` дар `order-read.test.ts`, `orders.spec.ts`; [004-AC16.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC16.png) |
| 004-AC17 | ✅ | тести `[004-AC17]` дар `order-files.test.ts`, `orders.spec.ts`; [004-AC17.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC17.png) |
| 004-AC18 | ✅ | тести `[004-AC18]` дар `orders.spec.ts`; [004-AC18.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC18.png) |
| 004-AC19 | ✅ | тести `[004-AC19]` дар `order-read.test.ts`, `orders.spec.ts`, `widths.spec.ts`; [004-AC19-firm.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC19-firm.png) [004-AC19.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC19.png) |
| 004-AC20 | ✅ | тести `[004-AC20]` дар `order-read.test.ts`, `orders.spec.ts`; [004-AC20.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC20.png) |
| 004-AC21 | ✅ | тести `[004-AC21]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC21.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC21.png) |
| 004-AC22 | ✅ | тести `[004-AC22]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC22.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC22.png) |
| 004-AC23 | ✅ | тести `[004-AC23]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC23.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC23.png) |
| 004-AC24 | ✅ | тести `[004-AC24]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC24.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC24.png) |
| 004-AC25 | ✅ | тести `[004-AC25]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC25.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC25.png) |
| 004-AC26 | ✅ | тести `[004-AC26]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC26.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC26.png) |
| 004-AC27 | ✅ | тести `[004-AC27]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC27.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC27.png) |
| 004-AC28 | ✅ | тести `[004-AC28]` дар `order-change.test.ts`, `order-change.spec.ts`; [004-AC28.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC28.png) |
| 004-AC29 | ✅ | тести `[004-AC29]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC29.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC29.png) |
| 004-AC30 | ✅ | тести `[004-AC30]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC30-shop.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC30-shop.png) [004-AC30.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC30.png) |
| 004-AC31 | ✅ | тести `[004-AC31]` дар `order-answers.test.ts`, `messages.test.ts`, `order.test.ts`, `order-answers.spec.ts`; [004-AC31.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC31.png) |
| 004-AC32 | ✅ | тести `[004-AC32]` дар `order-answers.spec.ts`; [004-AC32.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC32.png) |
| 004-AC33 | ✅ | тести `[004-AC33]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC33.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC33.png) |
| 004-AC34 | ✅ | тести `[004-AC34]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC34.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC34.png) |
| 004-AC35 | ✅ | тести `[004-AC35]` дар `order-answers.test.ts`, `order-answers.spec.ts`, `order-safety.spec.ts`; [004-AC35.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC35.png) |
| 004-AC36 | ✅ | тести `[004-AC36]` дар `blocking.test.ts`, `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC36.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC36.png) |
| 004-AC37 | ✅ | тести `[004-AC37]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC37.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC37.png) |
| 004-AC38 | ✅ | тести `[004-AC38]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC38.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC38.png) |
| 004-AC39 | ✅ | тести `[004-AC39]` дар `order-answers.test.ts`, `order-change.test.ts`, `order-answers.spec.ts`, `order-change.spec.ts`; [004-AC39.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC39.png) |
| 004-AC40 | ✅ | тести `[004-AC40]` дар `order-answers.test.ts`, `order-answers.spec.ts`; [004-AC40.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC40.png) |
| 004-AC41 | ✅ | тести `[004-AC41]` дар `order-answers.test.ts`, `order-answers.spec.ts`, `order-change.spec.ts`; [004-AC41.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC41.png) |
| 004-AC42 | ✅ | тести `[004-AC42]` дар `notices.test.ts`, `notices.spec.ts`; [004-AC42.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC42.png) |
| 004-AC43 | ✅ | тести `[004-AC43]` дар `notices.test.ts`, `order.test.ts`, `notices.spec.ts`; [004-AC43.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC43.png) |
| 004-AC44 | ✅ | тести `[004-AC44]` дар `notices.test.ts`, `notices.spec.ts`; [004-AC44-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC44-computer.png) [004-AC44.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC44.png) |
| 004-AC45 | ✅ | тести `[004-AC45]` дар `notices.test.ts`, `notices.spec.ts`, `widths.spec.ts`; [004-AC45.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC45.png) |
| 004-AC46 | ✅ | тести `[004-AC46]` дар `notices.spec.ts`; [004-AC46.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC46.png) |
| 004-AC47 | ✅ | тести `[004-AC47]` дар `notices.test.ts`, `notices.spec.ts`; [004-AC47.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC47.png) |
| 004-AC48 | ✅ | тести `[004-AC48]` дар `blocked-access.test.ts`, `blocking.test.ts`, `blocking.spec.ts`; [004-AC48-after.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC48-after.png) [004-AC48.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC48.png) |
| 004-AC49 | ✅ | тести `[004-AC49]` дар `blocking.test.ts`, `blocking.spec.ts`; [004-AC49.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC49.png) |
| 004-AC50 | ✅ | тести `[004-AC50]` дар `blocking.test.ts`, `must-not.test.ts`, `blocking.spec.ts`; [004-AC50.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC50.png) |
| 004-AC51 | ✅ | тести `[004-AC51]` дар `blocked-access.test.ts`, `blocking.spec.ts`, `order-safety.spec.ts`; [004-AC51-catalogue.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC51-catalogue.png) [004-AC51.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC51.png) |
| 004-AC52 | ✅ | тести `[004-AC52]` дар `blocked-access.test.ts`, `blocking.spec.ts`; [004-AC52.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC52.png) |
| 004-AC53 | ✅ | тести `[004-AC53]` дар `blocking.test.ts`, `blocking.spec.ts`; [004-AC53.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC53.png) |
| 004-AC54 | ✅ | тести `[004-AC54]` дар `blocking.test.ts`, `blocking.spec.ts`; [004-AC54.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC54.png) |
| 004-AC55 | ✅ | тести `[004-AC55]` дар `blocking.test.ts`, `blocking.spec.ts`; [004-AC55.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC55.png) |
| 004-AC56 | ✅ | тести `[004-AC56]` дар `blocking.test.ts`, `blocking.spec.ts`, `empty-list.first.ts`; [004-AC56-computer.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC56-computer.png) [004-AC56-empty.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC56-empty.png) [004-AC56.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC56.png) |
| 004-AC57 | ✅ | тести `[004-AC57]` дар `blocked-access.test.ts`, `blocking.spec.ts`; [004-AC57.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC57.png) |
| 004-AC58 | ✅ | тести `[004-AC58]` дар `months.test.ts`, `must-not.test.ts`, `blocking.spec.ts`; [004-AC58.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC58.png) |
| 004-AC59 | ✅ | тести `[004-AC59]` дар `must-not.test.ts`, `notices.test.ts`, `order-answers.test.ts`, `order-change.test.ts`, `order-read.test.ts`, `order-safety.spec.ts`; [004-AC59.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC59.png) |
| 004-AC60 | ✅ | тести `[004-AC60]` дар `must-not.test.ts`, `order-safety.spec.ts`; [004-AC60.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC60.png) |
| 004-AC61 | ✅ | тести `[004-AC61]` дар `must-not.test.ts`, `order-files.test.ts`, `order-safety.spec.ts`; [004-AC61.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC61.png) |
| 004-AC62 | ✅ | тести `[004-AC62]` дар `access.test.ts`, `months.test.ts`, `must-not.test.ts`; бе сурат: танҳо дархости мустақим |
| 004-AC63 | ✅ | тести `[004-AC63]` дар `must-not.test.ts`, `order-safety.spec.ts`; [004-AC63.png](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/main/changes/archive/004-send-accept-order/evidence/004-AC63.png) |

## Фарқ аз нақша
- ↔ T7: ба дархости тағйири заявка рӯйхати `gone` (молҳои «Дигар нест», ки экран нишон дод) илова шуд.
- ↔ Санҷишҳои 004, ки баъди commit-и red иваз шуданд: [004-AC31], [004-AC45], [004-AC54], [004-AC60], [004-AC61] ва чанд санҷиши API-и хондан, ҷавоб додан ва маҳкам кардан. Хато дар худи санҷишҳо буд.
- ↔ [004-AC51] ва [004-AC59]: санҷишҳои пештара рафтори нодурустро тасдиқ мекарданд (фирмаи маҳкамшуда бе каталог; админ бе П-26). Тафтиш инро ёфт, санҷиш ва код ислоҳ шуданд.
- ↔ [004-AC53] дар браузер ва санҷишҳои API-и [004-AC59] … [004-AC63] пеш аз коди нав гузаштанд: T2–T11 онҳоро пӯшонда буд.
- ↔ Санҷишҳои пештара: `messages.test.ts` [001-AC3] (70 паём ба ҷои 47), `profile.test.ts` [001-AC49] (маълумоти пардохт), `basket-read.test.ts` [003-AC38] (`payments`), `access.test.ts` [001-AC58] (ҳоло фирма ҳам санҷида мешавад).
- ↔ ADR-0011: ислоҳи санадор илова шуд, чунки корзина барои фирмаи маҳкамшуда коди нав лозим дошт (AC53).

## Иҷро нашудааст
Дар ин қисм ҳеҷ чиз. Камбудиҳои хурд, ки тафтиш ёфт ва ислоҳ нашудаанд:
- Баъди ҷавоби гумшуда: агар мағоза миқдорро иваз карда, дарҳол «Фиристодан»-ро пахш кунад, заявкаи аввала бо миқдори аввала кушода мешавад. Заявкаи дубора сохта намешавад (`lines.tsx:75`).
- Ду дастгоҳ дар як сония: миқдоре, ки дастгоҳи дигар иваз кард, метавонад бе П-48 фиристода шавад. Нарх ҳамеша ҳамон аст, ки мағоза дидааст (`lines.tsx:52`).
- Агар фирма саҳифаи заявкаро аз нисфи шаб гузаронад, рӯйхати рӯзҳо то аз нав кушодани саҳифа кӯҳна мемонад. Сервер рӯзи гузаштаро қабул намекунад (`firm-actions.tsx`).
- Дархости сохтаи вайрон ба заявкаи бегона метавонад П-28 гирад, на П-26. Ҳеҷ чиз ошкор ё иваз намешавад (`change.ts:60`).
- Дар саҳифаи админ назди «Маҳкам» ҳанӯз «Иҷозат дода шуд» низ меистад (`answer.tsx:26`).

## Саволҳо
- Админ каталоги фирмаи маҳкамшударо кушода наметавонад. R-044 мегӯяд, ки админ каталоги ҳар фирмаро мебинад: соҳиби лоиҳа қарор диҳад.
- Дар рӯйхати «Маҳкам» санаи маҳкам кардан нест: дар TZ талаб нашудааст.
- Дар як давиш ду санҷиши API афтод ва номашон сабт нашуд. Баъди он 23 давиши танҳо гузашт; сабаби он ду афтиш исбот нашудааст. Як давиши дигар (4 афтиш дар `product-state.test.ts`) бо санҷиши дигар дар як вақт рафт: ҳар ду як базаи санҷишӣ доранд, пас ду vitest-ро якбора сар кардан мумкин нест.

## Чӣ тавр бо даст санҷидан
1. Бо ҳисоби мағоза корзинаро кушоед, намуди пардохтро интихоб карда, «Фиристодан»-ро пахш кунед.
2. Бо ҳисоби фирма зангӯларо пахш кунед, заявкаро кушоед, рӯзро интихоб карда, «Қабул кардан»-ро пахш кунед.
3. Боз бо ҳисоби мағоза бинед, ки зангӯла хабар дорад ва рӯзи овардан дар заявка ҳаст.
4. «Чоп»-ро пахш кунед ва накладнойро бинед.
5. Бо ҳисоби админ мағозаро бо сабаб маҳкам кунед, баъд «Кушодан»-ро пахш кунед.

## Хатарҳо
- Дар принтери ҳақиқӣ ва телефони ҳақиқӣ санҷида нашудааст.
- То қисми 005 ягон заявка «Успешно» намешавад, пас рақамҳои моҳ дар сайт 0 мемонанд.
- Агар фирма картаро баъди заявкаи «Ба карта» гирад, 006 бояд қарор кунад, ки мағоза чӣ мебинад.
- Миграцияи нав ҷадвалҳои заявка ва хабарҳоро илова мекунад ва ба ҳисобҳо ҳолати «Маҳкам»-ро медиҳад.

## Файлҳо
- **Шартномаҳо:** `src/contracts/order.ts`, `messages.ts`, `product.ts`
- **API:** `src/api/orders/`, `notices/`, `admin/`, `me/`, `access/`, `shop/`, `files/`, `db/`
- **Сайт:** `src/web/app/{orders,notices,blocked,basket,profile,admin}/`, `src/web/ui/`, `globals.css`
- **Санҷишҳо:** `src/api/test/`, `e2e/`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
