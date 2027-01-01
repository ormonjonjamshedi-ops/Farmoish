---
status: approved
change: "005"
spec: changes/005-delivery-return/spec.md
created: 2027-01-01
---

# 005 — Plan

## Approach
The API owns every rule again; the site shows what it allows. Both sides confirm with one action each, the second one makes the order «Успешно».
The shop's return stands beside the order: the sent lines are never changed, the remaining goods and the sum are worked out from both.
A return nobody answered is settled by the next read or action, with the same function as an acceptance by the firm.
The API is built and tested first (T1–T7), then the screens (T8–T12).
When the накладной, the confirmations and the return form exist on screen (T10), work stops until the owner has seen them.

## Decisions
- **D1 — An overdue return is settled at the next look,** not by a nightly timer → [ADR-0012](../../docs/adr/0012-an-overdue-return-is-settled-at-the-next-look.md).
- **D2 — Returned goods are subtracted, not erased** → [ADR-0013](../../docs/adr/0013-returned-goods-are-subtracted-not-erased.md).
- **D3 — Confirmations, returns and answers are recorded as moves,** so a repeat is recognised and the other side's confirmation does not get in the way → [ADR-0014](../../docs/adr/0014-confirmations-and-returns-are-recorded-as-moves.md).
- **D4 — In code the shop's return is a `claim`.** `return` and `returned` already mean the firm's return of the whole order and the status «Возврат». The new status is `claimed`.
- **D5 — «The shop has ever confirmed» is not stored.** Confirmations are cleared only by the answer to a return, and sending a return is a confirmation, so it is true exactly when the shop's confirmation stands or a return exists (AC10). In the same way the day and the cancelling close when any confirmation or a return exists (AC8, AC11).
- **D6 — The return names lines, quantities and reasons, no prices.** The API counts both sums from the order's own lines; the sum in the form is only for the eye (Must NOT).
- **D7 — The order of checks in every action:** whose order (П-26), settle what is overdue, repeat, version and status (П-52), then the content (П-75, П-77, П-76, П-38). The role is refused even earlier, by the separate routes for shops and firms (AC39).
- **D8 — The return form is its own page,** `/orders/[id]/return`, like changing an order. Why: many goods do not fit under the накладной on a phone. П-74 with the list and the sum is a second step on the same page; «Не» goes back with everything still filled in.
- **D9 — Locks:** the order first, then its lines, as in 004. Settling a list locks the orders in the order of their id, so two lists read at once wait for each other.

Technical details not in the spec, for the owner to accept with this plan:
- In the return form the quantity of a chosen product starts empty; the shop types it.
- The reason is chosen with three buttons.
- The comment is shown on the page of the order, but not printed.
- П-87, П-91 and the returned goods stay on the page of the order for good, also after «Успешно».
- The same return sent again from another tab with other goods is not a repeat: it gets П-52.

## Contracts
**Messages:** П-71 … П-91 in `messages.ts`; `{рақам}` → `{number}`, `{рӯз}` → `{day}`, `{сабаб}` → `{reason}`, `{шумора}` → `{count}`, `{мағоза}` and `{фирма}` → `{name}`. П-84 and П-91 without a reason end after the first sentence, like П-66.

**`src/contracts/order.ts`**
- `ORDER_STATUSES` gains `claimed` («Возврат дархост шуд»).
- `CLAIM_REASONS = ['short', 'broken', 'wrong']` («Кам омад», «Вайрон», «Хато омад»), `ClaimReason`.
- `CLAIM_DAYS = 3`; `claimAnswerBy(today): string`, the last day for the answer.
- `claimQuantity(text, ordered): number | null`, a whole number from 1 to `ordered`; used by the form and the API.
- `ClaimState = 'waiting' | 'accepted' | 'rejected' | 'late'`; `late` = accepted because nobody answered.
- `Claim` = `{ state, answerBy, comment | null, answerReason | null, total, rest, lines: { id, photoId, name, unit, piecesPerBox | null, quantity, reason, sum }[] }`; `id` is the line of the order.
- `OrderBase` gains `confirmed: { firm: boolean, shop: boolean }` and `claim: Claim | null`. Its `lines` are the remaining goods after a partial return was accepted, otherwise all goods; `total` fits them.
- `ShopOrder.can` gains `confirm`, `claim`; `FirmOrder.can` gains `confirm`, `answer`.

| Method and path | For | Body → result |
|---|---|---|
| POST `/api/shop/orders/:id/confirm` | shop | `{version}` → `{}`; 409 П-52 |
| POST `/api/shop/orders/:id/claim` | shop | `{version, lines: {id, quantity, reason}[], comment?}` → `{}`; 400 П-75, П-76 (`count`), П-77, П-38; 409 П-52 |
| POST `/api/firm/orders/:id/confirm` | firm | `{version}` → `{}`; 409 П-52 |
| POST `/api/firm/orders/:id/claim/accept` | firm | `{version}` → `{}`; 409 П-52 |
| POST `/api/firm/orders/:id/claim/reject` | firm | `{version, reason?}` → `{}`; 400 П-38; 409 П-52 |

Someone else's order is 403 П-26 whatever was sent. A line that is not of this order, or named twice, is П-52. All five routes carry `@AllowBlocked()`.

**Who may what** (`rules.ts`), with *touched* = any confirmation stands or a return exists:

| Action | Status | And |
|---|---|---|
| firm or shop confirms | `accepted` | its own confirmation does not stand |
| shop returns goods | `accepted` | no return exists |
| firm answers the return | `claimed` | |
| firm names another day | `accepted`, day not over | not touched |
| firm returns the whole order | `sent`, `accepted` | the shop's confirmation does not stand and no return exists |
| shop cancels | `sent`, or `accepted` after the day | not touched |

**Answer to a return:** partial, accepted or late → `accepted`, both confirmations cleared, `total` counted anew. Everything returned → `returned`, lines and `total` stay. Rejected → `accepted`, both confirmations cleared, `total` stays.

**Tables** (one migration)
- `orders`: status also `claimed`; new `firm_confirmed_at`, `shop_confirmed_at`, `claim_state`, `claim_answer_by`, `claim_comment`, `claim_answer_reason`; CHECK on `claim_state`, and that it and `claim_answer_by` stand together.
- `order_claim_lines`: order_id (cascade), line_id → order_lines (primary key, cascade), quantity, reason; CHECK on both; index on order_id.
- `order_moves`: order_id (cascade), version (together the primary key), side, action (`confirm`, `claim`, `accept`, `reject`), seen, content, at; CHECK on side and action.

**Notifications:** П-80, П-81 for the first confirmation only; П-82 with the last day; П-83; П-84 with the reason. None for «Успешно» and for a late acceptance.

**Pages:** `/orders/[id]/return` is new; `/orders` and `/orders/[id]` change.

No new package and no new setting.

## Files
Create: `src/api/orders/act.ts` (the locked action, moved out of `answers.ts`), `src/api/orders/claims.ts`, `src/api/orders/settle.ts`, one migration, `src/web/app/orders/[id]/return/`, `src/web/app/orders/[id]/confirm.tsx`, `src/web/app/orders/[id]/claim.tsx`, tests, three ADRs.
Modify: messages, order contracts, schema, rules, answers, reading, reasons, both order controllers, module, накладной, actions of both sides, status tag, texts, styles, test helpers, tests named under Risks.

## Tasks
API tests are in `src/api/test/`, browser tests in `e2e/`.

- [x] T1 — Contracts: messages П-71 … П-91 in tg and ru, status `claimed` with its label, reasons, last day for the answer, quantity of a return, texts without a reason · AC: 005-AC16, 005-AC24, 005-AC25, 005-AC35 · files: src/contracts/messages.ts, src/contracts/messages.test.ts, src/contracts/order.ts, src/contracts/order.test.ts, src/web/ui/order-status.tsx, src/web/i18n/ui.ts
- [x] T2 — Tables and migration; both sides confirm, the second makes it «Успешно»; moves, repeats, the other side's confirmation meanwhile; П-80 and П-81 · AC: 005-AC1, 005-AC2, 005-AC3, 005-AC4, 005-AC5, 005-AC6, 005-AC7, 005-AC29, 005-AC31, 005-AC33 · files: src/api/db/schema.ts, src/api/db/migrations/, src/contracts/order.ts, src/api/orders/act.ts, src/api/orders/answers.ts, src/api/orders/rules.ts, src/api/orders/read.ts, src/api/orders/firm-orders.controller.ts, src/api/orders/shop-orders.controller.ts, src/api/app.module.ts, src/api/test/blocked-access.test.ts, src/api/test/order-kit.ts, src/api/test/order-confirm.test.ts
- [x] T3 — What a confirmation closes for the actions of 004, and the final «Успешно» · AC: 005-AC8, 005-AC9, 005-AC10, 005-AC11, 005-AC40 · files: src/api/orders/rules.ts, src/api/test/order-confirm.test.ts
- [x] T4 — The shop returns goods: checks, sums from the order, status, what both sides see, one return per order, nothing else allowed meanwhile, П-82 · AC: 005-AC8, 005-AC10, 005-AC11, 005-AC12, 005-AC14, 005-AC15, 005-AC16, 005-AC17, 005-AC18, 005-AC19, 005-AC20, 005-AC21, 005-AC29, 005-AC30, 005-AC31, 005-AC34, 005-AC40 · files: src/contracts/order.ts, src/api/orders/claims.ts, src/api/orders/reason.ts, src/api/orders/rules.ts, src/api/orders/read.ts, src/api/orders/shop-orders.controller.ts, src/api/app.module.ts, src/api/test/blocked-access.test.ts, src/api/test/order-kit.ts, src/api/test/order-claim.test.ts
- [x] T5 — The firm accepts or rejects: part, everything, rejection, remaining goods and sum, confirming anew, lists, П-83 and П-84 · AC: 005-AC10, 005-AC18, 005-AC21, 005-AC22, 005-AC23, 005-AC24, 005-AC26, 005-AC27, 005-AC28, 005-AC31, 005-AC33, 005-AC35, 005-AC40 · files: src/api/orders/claims.ts, src/api/orders/read.ts, src/api/orders/firm-orders.controller.ts, src/api/test/blocked-access.test.ts, src/api/test/order-claim-answer.test.ts
- [x] T6 — A return nobody answered: settled by lists, single orders and actions from the fourth day on, late answers refused · AC: 005-AC25, 005-AC26, 005-AC27, 005-AC28, 005-AC33 · files: src/api/orders/settle.ts, src/api/orders/act.ts, src/api/orders/read.ts, src/api/app.module.ts, src/api/test/order-claim-late.test.ts
- [x] T7 — Sweep of the API: blocked accounts go on, blocking leaves returns alone, strangers, visitors, the admin and the wrong role in every status, failures change nothing, a sent sum never counts, no card or contact number · AC: 005-AC32, 005-AC36, 005-AC37, 005-AC38, 005-AC39 · files: src/api/test/blocking.test.ts, src/api/test/must-not.test.ts, src/api/test/access.test.ts
- [x] T8 — Накладной and list: notes П-85 … П-91, returned goods with reasons and comment, sums, printing with and without «Возврат» · AC: 005-AC1, 005-AC2, 005-AC3, 005-AC19, 005-AC22, 005-AC23, 005-AC24, 005-AC25, 005-AC26, 005-AC27, 005-AC28, 005-AC41 · files: src/web/app/orders/[id]/note.tsx, src/web/app/orders/[id]/claim.tsx, src/web/app/orders/[id]/page.tsx, src/web/app/orders/page.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/fixtures.ts, e2e/order-returned.spec.ts
- [x] T9 — Buttons «Расондам», «Гирифтам, ҳамааш дуруст» with П-71, П-72 and П-73; what disappears afterwards; changed meanwhile, pressed twice, lost answer, no connection · AC: 005-AC1, 005-AC2, 005-AC3, 005-AC4, 005-AC5, 005-AC6, 005-AC7, 005-AC8, 005-AC9, 005-AC10, 005-AC11, 005-AC29, 005-AC30, 005-AC31, 005-AC32, 005-AC40 · files: src/web/app/orders/[id]/confirm.tsx, src/web/app/orders/[id]/firm-actions.tsx, src/web/app/orders/[id]/shop-actions.tsx, src/web/i18n/ui.ts, e2e/order-confirm.spec.ts
- [x] T10 — The return form: goods, quantity, reason, comment, sum, П-74 with the list, all refusals, typed data stays; then STOP: show the owner the order page with the confirmations, the return form and the накладной with «Возврат» at 390 and 1440 px and on paper, and write the answer in the Log · AC: 005-AC12, 005-AC13, 005-AC14, 005-AC15, 005-AC16, 005-AC17, 005-AC18, 005-AC21, 005-AC29, 005-AC30, 005-AC31, 005-AC32 · files: src/web/app/orders/[id]/return/page.tsx, src/web/app/orders/[id]/return/form.tsx, src/web/app/orders/[id]/act.ts, src/web/app/orders/[id]/shop-actions.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/order-claim.spec.ts
- [ ] T11 — The firm's answer on the order page: accept with П-78, reject with П-79 and a reason, the whole way to «Успешно» · AC: 005-AC18, 005-AC20, 005-AC22, 005-AC23, 005-AC24, 005-AC25, 005-AC26, 005-AC31, 005-AC32 · files: src/web/app/orders/[id]/firm-actions.tsx, src/web/i18n/ui.ts, e2e/order-claim-answer.spec.ts
- [ ] T12 — Notifications on their page, blocked people, direct requests, text that is not run as code, widths 390 … 1440 with 100-character names in tg and ru · AC: 005-AC33, 005-AC34, 005-AC35, 005-AC36, 005-AC37, 005-AC38, 005-AC39 · files: e2e/notices.spec.ts, e2e/blocking.spec.ts, e2e/order-safety.spec.ts, e2e/widths.spec.ts, src/web/app/globals.css

## Coverage matrix
"unit" = Vitest on `src/contracts`. "api" = Vitest against the real API and a real PostgreSQL, with a fake clock. "e2e" = Playwright in Chrome, with a screenshot.

| AC | Task | Proven by |
|---|---|---|
| 005-AC1 | T2, T8, T9 | api `[005-AC1] the firm confirms, the status stays`; e2e `[005-AC1] P71, then P89 for both sides` |
| 005-AC2 | T2, T8, T9 | api `[005-AC2] the shop confirms, the status stays`; e2e `[005-AC2] P72, then P90 for both sides` |
| 005-AC3 | T2, T8, T9 | api `[005-AC3] the second confirmation makes it done, in both orders`; e2e `[005-AC3] order and list of both sides` |
| 005-AC4 | T2, T9 | api `[005-AC4] each side sees that the other confirmed`; e2e `[005-AC4] P73 only for the second` |
| 005-AC5 | T2, T9 | api `[005-AC5] before, on and after the promised day, either side first`; e2e `[005-AC5]` |
| 005-AC6 | T2, T9 | api `[005-AC6] a new confirmation of the same side: P52`; e2e `[005-AC6] no button any more` |
| 005-AC7 | T2, T9 | api `[005-AC7] counted in the month it became done in Dushanbe`; e2e `[005-AC7] the admin sees the order and its shop` |
| 005-AC8 | T3, T4, T9 | api `[005-AC8] no other day after either confirmation or a return`; e2e `[005-AC8] not offered` |
| 005-AC9 | T3, T9 | api `[005-AC9] the firm returns after its own confirmation`; e2e `[005-AC9] after P57` |
| 005-AC10 | T3, T4, T5, T9 | api `[005-AC10] not once the shop confirmed, also after an answered return`; e2e `[005-AC10] not offered` |
| 005-AC11 | T3, T4, T9 | api `[005-AC11] no cancelling after the day once anyone confirmed or returned`; e2e `[005-AC11] not offered` |
| 005-AC12 | T4, T10 | api `[005-AC12] allowed before and after the own confirmation`; e2e `[005-AC12] the two names of the button` |
| 005-AC13 | T10 | e2e `[005-AC13] all goods, none chosen, reasons, comment, the sum follows` |
| 005-AC14 | T4, T10 | api `[005-AC14] claimed, also when the firm had confirmed`; e2e `[005-AC14] P74 with goods, quantities and sum` |
| 005-AC15 | T4, T10 | api and e2e `[005-AC15] P75` |
| 005-AC16 | T1, T4, T10 | unit `[005-AC16] whole numbers from 1 to the ordered one`; api `[005-AC16] empty, half, 0, one too many`; e2e `[005-AC16] P76 with the number` |
| 005-AC17 | T4, T10 | api `[005-AC17] no or an unknown reason`; e2e `[005-AC17] P77` |
| 005-AC18 | T4, T5, T10, T11 | api `[005-AC18] 500 signs pass, 501 do not, comment and reason`; e2e `[005-AC18] P38` |
| 005-AC19 | T4, T8 | api `[005-AC19] goods, comment, both sums at the order's prices, last day`; e2e `[005-AC19] P85 for the firm, P86 for the shop` |
| 005-AC20 | T4, T11 | api `[005-AC20] every other action on a claimed order: P52`; e2e `[005-AC20] only two buttons for the firm, none for the shop` |
| 005-AC21 | T4, T5, T10 | api `[005-AC21] a second return, waiting, accepted and rejected: P52`; e2e `[005-AC21] not offered` |
| 005-AC22 | T5, T8, T11 | api `[005-AC22] remaining goods and sum, confirmations cleared, also after a new catalogue price`; e2e `[005-AC22] after P78` |
| 005-AC23 | T5, T8, T11 | api `[005-AC23] everything back: returned, goods and sum stay`; e2e `[005-AC23]` |
| 005-AC24 | T1, T5, T8, T11 | unit `[005-AC24] P91 without a reason`; api `[005-AC24] rejected, goods and sum stay, confirmations cleared`; e2e `[005-AC24] P79, then P91 on both sides` |
| 005-AC25 | T1, T6, T8, T11 | unit `[005-AC25] the last day for an answer`; api `[005-AC25] the last minute of the third day and the first of the fourth, part and everything, a late answer P52`; e2e `[005-AC25] P87 on both sides, an answer from an old page P52` |
| 005-AC26 | T5, T6, T8, T11 | api `[005-AC26] both confirm anew after accepted, late and rejected`; e2e `[005-AC26] P88 and the way to «Успешно»` |
| 005-AC27 | T5, T6, T8 | api `[005-AC27] remaining and returned goods, part, everything, late`; e2e `[005-AC27] on the page and in print view` |
| 005-AC28 | T5, T6, T8 | api `[005-AC28] status and sum in both lists, also when only the list is opened after the third day`; e2e `[005-AC28]` |
| 005-AC29 | T2, T4, T9, T10 | api `[005-AC29] confirming and returning with the version before the other's confirmation`; e2e `[005-AC29] from a page opened earlier` |
| 005-AC30 | T4, T9, T10 | api `[005-AC30] any other change meanwhile, two different actions at the same moment`; e2e `[005-AC30] the order became «Успешно» while the form was filled: P52` |
| 005-AC31 | T2, T4, T5, T9, T10, T11 | api `[005-AC31] repeats, also at the same moment and after later moves: one change, one notification; other content is no repeat`; e2e `[005-AC31] double press and a lost answer` |
| 005-AC32 | T7, T9, T10, T11 | api `[005-AC32] a failure changes nothing`; e2e `[005-AC32] P28 and P27, typed data stays` |
| 005-AC33 | T2, T5, T6, T12 | api `[005-AC33] the first confirmation only, before and after a return, none for a late acceptance`; e2e `[005-AC33] P80 and P81` |
| 005-AC34 | T4, T12 | api `[005-AC34] one P82 with the last day, no P81`; e2e `[005-AC34]` |
| 005-AC35 | T1, T5, T12 | unit `[005-AC35] P84 without a reason`; api `[005-AC35] P83, P84 with and without a reason`; e2e `[005-AC35]` |
| 005-AC36 | T7, T12 | api `[005-AC36] a blocked firm and a blocked shop do everything, the three days run on`; e2e `[005-AC36]` |
| 005-AC37 | T7, T12 | api `[005-AC37] blocking either side leaves a waiting return`; e2e `[005-AC37]` |
| 005-AC38 | T7, T12 | api `[005-AC38] visitor, pending, rejected, another firm and shop, admin: P26, nothing changed`; e2e `[005-AC38]` |
| 005-AC39 | T7, T12 | api `[005-AC39] every action of the other role in every status: P26`; e2e `[005-AC39]` |
| 005-AC40 | T3, T4, T5, T9 | api `[005-AC40] every action on sent, done, returned and cancelled orders: P52`; e2e `[005-AC40] no buttons` |
| 005-AC41 | T8 | e2e `[005-AC41] waiting and rejected: goods on the page, not in print view` |

Must NOT, beyond the ACs: T7 proves that a sum or price sent along never counts, that no answer of this part carries a card or contact number, also after «Успешно», and that the admin gets only the numbers of the month; T12 proves that a comment and a reason are shown as text and that no page moves sideways.

## Risks
- **Earlier tests change on purpose.** The table of messages has 91 rows instead of 70 (`[001-AC3]`), the written list of routes open to blocked accounts gains five (`[004-AC51]`), `can` has more fields, and accepted orders show more buttons (`[004-AC33]`, `[004-AC34]`, `[004-AC54]`). Each changed test is listed in the report as ↔.
- **Moving the locked action out of `answers.ts`** touches code that 004 relies on. The tests of 004 must stay green without a change to their rules, above all `[004-AC39]`: an old version of accepting, naming a day, returning and cancelling still gets П-52.
- **A read that writes.** Opening a list may change orders. Two people opening at the same moment must not settle twice; T6 tests it with simultaneous reads.
- **006 must settle first** before it counts a debt or shows a card number (written in ADR-0012).
- **Two kinds of return with one word on the screen:** the firm's «Возврат кардан» for the whole order and the answer to the shop's return. They are never offered together; the owner judges the wording at the STOP in T10.
- **The firm can confirm a delivery that did not happen.** The shop then simply does not confirm, and the order stays «Қабул шуд» without a time limit; the owner chose this (spec, R-030).
- **Printing on a real printer** is still not tested, only the print view in Chrome.

## Log
- 2027-01-01 — created.
- 2027-01-02 — T10 STOP: the owner saw the order page with the two buttons, the return form and the накладной with «Возврат» at 390 and 1440 px and the print view (`evidence/show-*.png`), and answered «Маъқул, давом деҳ». Also asked whether «Возврат кардан» and «Возврат додан» are confusing; no change was requested.
