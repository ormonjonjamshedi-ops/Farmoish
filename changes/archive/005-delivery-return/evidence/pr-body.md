# 005 — Расонидан, гирифтан ва возврати мағоза

## Чӣ ва чаро
Фирма мегӯяд, ки молро расонд, мағоза мегӯяд, ки онро гирифт, ва заявка «Успешно» мешавад. Агар мол кам, вайрон ё хато омада бошад, мағоза ҳамон молро возврат медиҳад ва фирма дар 3 рӯз ҷавоб медиҳад. Ҳарду тараф ҳамеша мебинанд, ки чӣ қабул шуд, чӣ баргашт ва маблағи дуруст чанд аст.

## Чӣ хел
- Возврате, ки ба он ҷавоб надоданд, бо кушодани навбатии заявка қабулшуда ҳисоб мешавад, бе кори шабона: [ADR-0012](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/docs/adr/0012-an-overdue-return-is-settled-at-the-next-look.md).
- Моли баргашта аз заявка тарҳ мешавад, вале нест карда намешавад: [ADR-0013](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/docs/adr/0013-returned-goods-are-subtracted-not-erased.md).
- Ҳар тасдиқ, возврат ва ҷавоб сабт мешавад, то пахши дубора як бор ҳисоб шавад: [ADR-0014](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/docs/adr/0014-confirmations-and-returns-are-recorded-as-moves.md).
- Маблағи возврат ҳамеша дар сервер ва бо нархи худи заявка ҳисоб мешавад.
- TZ ба v1.5 расид: [CR-005](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/tz/changes/CR-005.md).

## Талабот ва далел
Санҷишҳо: typecheck, lint, 348 vitest, 327 Playwright гузаштанд. Далели пурра: [evidence.md](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence.md).

| AC | Ҳолат | Далел |
|---|---|---|
| 005-AC1 | ✅ | `order-confirm.spec.ts`, `order-returned.spec.ts`, `widths.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC1-note.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC1.png) |
| 005-AC2 | ✅ | `order-confirm.spec.ts`, `order-returned.spec.ts`, `widths.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC2-note.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC2.png) |
| 005-AC3 | ✅ | `order-confirm.spec.ts`, `order-returned.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC3-list.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC3.png) |
| 005-AC4 | ✅ | `order-confirm.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC4.png) |
| 005-AC5 | ✅ | `order-confirm.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC5.png) |
| 005-AC6 | ✅ | `order-confirm.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC6.png) |
| 005-AC7 | ✅ | `order-confirm.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC7.png) |
| 005-AC8 | ✅ | `order-confirm.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC8.png) |
| 005-AC9 | ✅ | `order-confirm.spec.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC9.png) |
| 005-AC10 | ✅ | `order-confirm.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC10.png) |
| 005-AC11 | ✅ | `order-confirm.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC11.png) |
| 005-AC12 | ✅ | `order-claim.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC12.png) |
| 005-AC13 | ✅ | `order-claim.spec.ts`, `widths.spec.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC13.png) |
| 005-AC14 | ✅ | `order-claim.spec.ts`, `widths.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC14-ask.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC14.png) |
| 005-AC15 | ✅ | `order-claim.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC15.png) |
| 005-AC16 | ✅ | `order-claim.spec.ts`, `order-claim.test.ts`, `order.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC16.png) |
| 005-AC17 | ✅ | `order-claim.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC17.png) |
| 005-AC18 | ✅ | `order-claim-answer.spec.ts`, `order-claim.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC18-answer.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC18.png) |
| 005-AC19 | ✅ | `order-returned.spec.ts`, `order-safety.spec.ts`, `widths.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC19-shop.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC19.png) |
| 005-AC20 | ✅ | `order-claim-answer.spec.ts`, `widths.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC20-shop.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC20.png) |
| 005-AC21 | ✅ | `order-claim.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC21.png) |
| 005-AC22 | ✅ | `order-claim-answer.spec.ts`, `order-returned.spec.ts`, `widths.spec.ts`, `order-claim-answer.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC22-ask.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC22.png) |
| 005-AC23 | ✅ | `order-claim-answer.spec.ts`, `order-returned.spec.ts`, `order-claim-answer.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC23-answer.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC23.png) |
| 005-AC24 | ✅ | `order-claim-answer.spec.ts`, `order-returned.spec.ts`, `order-safety.spec.ts`, `widths.spec.ts`, `order-claim-answer.test.ts`, `order.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC24-ask.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC24.png) |
| 005-AC25 | ✅ | `order-claim-answer.spec.ts`, `order-returned.spec.ts`, `order-claim-late.test.ts`, `order.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC25-late.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC25.png) |
| 005-AC26 | ✅ | `order-claim-answer.spec.ts`, `order-returned.spec.ts`, `order-claim-answer.test.ts`, `order-claim-late.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC26-done.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC26.png) |
| 005-AC27 | ✅ | `order-returned.spec.ts`, `order-claim-answer.test.ts`, `order-claim-late.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC27-all-print.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC27-print.png) |
| 005-AC28 | ✅ | `order-returned.spec.ts`, `order-claim-answer.test.ts`, `order-claim-late.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC28.png) |
| 005-AC29 | ✅ | `order-claim.spec.ts`, `order-confirm.spec.ts`, `order-claim.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC29.png) |
| 005-AC30 | ✅ | `order-claim.spec.ts`, `order-confirm.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC30-return.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC30.png) |
| 005-AC31 | ✅ | `order-claim-answer.spec.ts`, `order-claim.spec.ts`, `order-confirm.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC31-answer.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC31.png) |
| 005-AC32 | ✅ | `order-claim-answer.spec.ts`, `order-claim.spec.ts`, `order-confirm.spec.ts`, `must-not.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC32-answer.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC32-return.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC32.png) |
| 005-AC33 | ✅ | `notices.spec.ts`, `order-claim-answer.test.ts`, `order-claim-late.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC33-firm.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC33.png) |
| 005-AC34 | ✅ | `notices.spec.ts`, `order-claim.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC34.png) |
| 005-AC35 | ✅ | `notices.spec.ts`, `order-safety.spec.ts`, `order-claim-answer.test.ts`, `order.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC35.png) |
| 005-AC36 | ✅ | `blocking.spec.ts`, `blocking.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC36-form.png), [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC36.png) |
| 005-AC37 | ✅ | `blocking.spec.ts`, `blocking.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC37.png) |
| 005-AC38 | ✅ | `order-safety.spec.ts`, `must-not.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC38.png) |
| 005-AC39 | ✅ | `order-safety.spec.ts`, `must-not.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC39.png) |
| 005-AC40 | ✅ | `order-confirm.spec.ts`, `order-claim-answer.test.ts`, `order-claim.test.ts`, `order-confirm.test.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC40.png) |
| 005-AC41 | ✅ | `order-returned.spec.ts`; [расм](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/67ec8421267c3d9ca317a0a03d959bfbb79c6dd7/changes/005-delivery-return/evidence/005-AC41.png) |

## Фарқ аз нақша
- ↔ Тестҳои 005, ки баъди commit-и red иваз шуданд, чунки хато дар худи тест буд: T2 [005-AC7]; T4 [005-AC16], [005-AC17] ва `order-kit.ts`; T5 [005-AC26], [005-AC33], [005-AC35]; T6 [005-AC26]; T9 [005-AC1], [005-AC40].
- ↔ T2: commit-и `1fae6fa` бо як тести нагузашта рафт, commit-и навбатӣ `821ed5a` онро ислоҳ кард.
- ↔ Тестҳое, ки пеш аз коди нав гузаштанд, чунки вазифаҳои пештара ин қоидаҳоро аллакай иҷро мекарданд: T3 [005-AC9], [005-AC40]; ҳамаи T7 (бинобар ин commit-и red надорад); T12 [005-AC33] … [005-AC35], [005-AC37] … [005-AC39].
- ↔ T12: `orders/[id]/return/page.tsx` низ ислоҳ шуд (файли T10): мағозаи маҳкамшуда формаи возвратро кушода наметавонист [005-AC36]. Ба се файли e2e харитаи санҷишӣ илова шуд, то расмҳо «Хато шуд» надошта бошанд.
- ↔ Дар нақша набуд: `notes.tsx`, `lib/reason-label.ts`. Тағйир лозим нашуд: `app.module.ts` дар T2, `orders/page.tsx` дар T8.
- ↔ Тестҳои пештара, ки қасдан иваз шуданд: `messages.test.ts` [001-AC3] (91 паём ба ҷои 70); `blocked-access.test.ts` [004-AC51] (5 роҳи нав); `order-safety.spec.ts` [004-AC35], [004-AC51] (функсияи умумӣ, санҷиш ҳамон аст); `widths.spec.ts` (дар ҳамаи саҳифаҳо элементҳои бештар месанҷад).
- ↔ Тафтиш ёфт ва ислоҳ шуд: дархости вайрон ба заявкаи бегона П-28 мегирифт, на П-26 [005-AC38]; рӯйхат ба ҷои адад ҳамчун миқдор қабул мешуд [005-AC16].
- ↔ Тафтиш ёфт, ки чанд тест камтар аз номаш месанҷид: [005-AC5], [005-AC8], [005-AC10], [005-AC11], [005-AC26], [005-AC27], [005-AC30], [005-AC33], [005-AC40], [005-AC41] қавӣ шуданд. Панҷ қоида қасдан вайрон карда шуд ва тестҳо ҳар панҷро доштанд.
- ↔ ADR-0010: ислоҳи санадор илова шуд, чунки ADR-0014 ду ҷумлаи онро барои тасдиқ, возврат ва ҷавоб иваз кард.
- ↔ `e2e/helpers.ts` ва `e2e/orders.spec.ts` [004-AC18]: расми тестҳо акнун харитаро интизор мешавад ва ба папкаи архившудаи 004 дигар наменависад. Санҷиши худи саҳифаҳо ҳамон аст.

## Иҷро нашудааст
Дар ин қисм ҳеҷ чиз. Камбудиҳои хурди ихтиёрӣ, ки тафтиш ёфт ва ислоҳ нашудаанд:
- Дар саволи П-74 воҳиди мол (штук ё коробка) нест. Агар як мол ҳам бо штук ва ҳам бо коробка фармоиш шуда бошад, ду сатр танҳо бо нарх фарқ мекунанд (`return/form.tsx:75`).
- Агар ҷавоби сервер гум шавад ва мағоза ба ҷои пахши дубора саҳифаи формаро аз нав кушояд, П-52-ро мебинад, ҳарчанд ки возвратро худаш фиристодааст. Возврат дуруст сабт шудааст (`return/page.tsx:14`).
- Аз қисмҳои пештара: дархости сохтаи вайрон ба чанд роҳи дигар ҳанӯз П-28 мегирад (`send.ts:24`, `seen.ts:15`, `basket.ts:14`, `auth.controller.ts:31`, `notices.controller.ts:19`). Ҳеҷ чиз ошкор ё иваз намешавад.

## Саволҳо
- Чоп дар принтери ҳақиқӣ ва сайт дар телефони ҳақиқӣ санҷида нашудаанд, танҳо дар Chrome.
- Дар экрани тақрибан 900 px сутуни молҳо дар саҳифаи заявка танг аст. Ҳеҷ чиз берун намебарояд; аз қисми 004 чунин аст.
- Аз қисми 004 кушода мондааст: админ каталоги фирмаи маҳкамшударо кушода наметавонад, ҳол он ки R-044 мегӯяд, ки админ каталоги ҳар фирмаро мебинад. Соҳиби лоиҳа қарор диҳад.

## Чӣ тавр бо даст санҷидан
1. Бо ҳисоби фирма заявкаи «Қабул шуд»-ро кушоед, «Расондам» ва баъд «Тасдиқ кардан»-ро пахш кунед.
2. Бо ҳисоби мағоза ҳамон заявкаро кушоед ва «Гирифтам, вале камбудӣ ҳаст»-ро пахш кунед.
3. Як молро қайд кунед, миқдорро камтар аз заявка нависед ва сабабро интихоб кунед, «Фиристодан» ва баъд «Ҳа, фиристодан»-ро пахш кунед.
4. Боз бо ҳисоби фирма заявкаро кушоед, «Возвратро қабул кардан» ва баъд «Ҳа, қабул кардан»-ро пахш кунед. Дар боло моли боқимонда, дар поён «Возврат» меистад.
5. Ҳарду тараф аз нав тасдиқ кунанд: заявка «Успешно» мешавад.
6. «Чоп»-ро пахш кунед ва накладнойро бинед.

## Хатарҳо
- Кушодани рӯйхат ё заявка акнун метавонад онро тағйир диҳад (возврате, ки мӯҳлаташ гузашт). Қисми 006 бояд пеш аз ҳисоби қарз ҳамин корро кунад (ADR-0012).
- Агар танҳо як тараф тасдиқ кунад, заявка бе мӯҳлат «Қабул шуд» мемонад: қарори соҳиби лоиҳа.
- Миграцияи нав ба заявкаҳо 6 сутун ва 2 ҷадвал илова мекунад. Заявкаҳои пештара тағйир намеёбанд.

## Файлҳо
- **Шартномаҳо:** `src/contracts/order.ts`, `messages.ts`
- **API:** `src/api/orders/` (`act.ts`, `claims.ts`, `settle.ts` нав), `src/api/db/`, `src/api/input.ts`
- **Сайт:** `src/web/app/orders/[id]/` (`return/`, `confirm.tsx`, `claim.tsx`, `notes.tsx` нав), `src/web/i18n/ui.ts`, `globals.css`
- **Санҷишҳо:** `src/api/test/`, `e2e/`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
