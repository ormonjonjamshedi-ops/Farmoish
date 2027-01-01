---
status: approved
change: "004"
spec: changes/004-send-accept-order/spec.md
created: 2027-01-01
---

# 004 — Plan

## Approach
The API owns every rule again: what may be ordered, today's price, who may do what in which status. The site shows screens and sends what it showed, only so that the API can compare.
An order is a copy of the basket at the moment of sending, with a version number, so neither a later price nor two people acting at once can change it unseen.
Shops and firms get separate routes (`/api/shop/orders`, `/api/firm/orders`), so the access mark alone refuses the wrong role.
The API is built and tested first (T1–T11), then the screens (T12–T18), then a sweep of the Must NOT list (T19).
After sending, the order list and the накладной exist on screen (T14), work stops until the owner has seen them.

## Decisions
- **D1 — An order is a copy with a version** → [ADR-0010](../../docs/adr/0010-an-order-is-a-copy-with-a-version.md).
- **D2 — A blocked account** signs in to marked routes only → [ADR-0011](../../docs/adr/0011-blocked-accounts-sign-in-to-marked-routes.md).
- **D3 — What the screen showed is sent along and compared, never counted with.** Sending and changing carry, for every line that counts, its id, quantity, price and pieces per box. Any difference from the database gives П-48 or П-53 and changes nothing (AC10, AC27). A product that came back meanwhile is a difference too.
- **D4 — One send, one order (AC12).** The page makes a random key when it opens; the order keeps it, unique for the shop. Sends of one shop run one after the other, and the key is looked up first, so a repeat gets the same order even though the basket is already empty.
- **D5 — Locks are always taken in one order:** accounts, products, basket lines; or order, products, order lines. Why: a send, a price change, a deletion and a block may meet, and must wait for each other instead of failing. A block that waits for a send then cancels that order too.
- **D6 — Order number:** random from 100000 to 999999, unique in the database, tried again when taken. Why: a counting number would show a shop how many orders a firm gets.
- **D7 — A saved change takes a fresh copy** of every remaining line (price, name, photo, pieces) and keeps the number and the day of sending. When nothing was changed, nothing is gone and the payment is still possible, nothing is written and nobody is notified (AC24).
- **D8 — «Ба карта»** is offered when the firm has both a card and a WhatsApp or Telegram number. The shop's answers carry only the list of possible payments, never the numbers (Must NOT).
- **D9 — Days are Dushanbe dates,** computed by the API from its clock. A delivery day is allowed from today to seven days after the day of acceptance; the promised day is over when today is later than it. One function in `src/contracts` decides, for the site and the API.
- **D10 — Notifications are rows** with the message code and its values, written in the same transaction as the change; the site makes the text, so it follows the chosen language. The other side is notified, never the one who acted.
- **D11 — The bell asks the API every 30 seconds** and on every page (`/api/me/state`: unread count and the reason of a block); not while the tab is hidden, and at once when it is shown again. Why not a permanent connection: one minute is enough by the spec, and it would need its own server set-up.
- **D12 — Opening the list marks as read only what was shown,** up to the newest shown one, so a notification that comes at that moment stays unread.
- **D13 — Printing** uses the browser and print styles on the накладной page; no PDF library.
- **D14 — «Фиристодан» waits for quantities being saved.** A number still in the field counts as shown; a wrong one gives П-44 and nothing is sent (AC11).

Technical details not in the spec, for the owner to accept with this plan:
- The firm's days are shown as up to eight buttons (today … the seventh day), not as a calendar.
- After signing in a firm still sees its profile first; the bell shows new orders there.
- Lists of orders and notifications have no pages for now.
- The phone number of the other side can be tapped to call.
- «Ҳолати заявка тағйир ёфтааст» also appears when the first press worked but its answer was lost; the page then shows the new status.

## Contracts
**Messages:** П-48 … П-70 in `messages.ts`; `{рақам}` → `{number}`, `{рӯз}` → `{day}`, `{сабаб}` → `{reason}`, `{мағоза}` and `{фирма}` → `{name}`. П-66 without a reason ends after the first sentence.

**`src/contracts/order.ts`** (prices in dirams, days as `YYYY-MM-DD`)
- `PAYMENTS = ['cash', 'card', 'credit']`, `Payment`; `OrderStatus = 'sent' | 'accepted' | 'cancelled' | 'returned' | 'done'` (`done` = «Успешно», set from 005 on).
- `parseCard(text): string | null` (16 digits, spaces allowed); `REASON_MAX = 500`; `DELIVERY_DAYS = 7`; `deliveryDays(today, acceptedOn?): { first, last }`.
- `Seen` = `{ id, quantity, price, pieces: number | null }`.
- `OrderLine` = `{ id, photoId, name, code | null, unit, piecesPerBox | null, quantity, price, sum }`.
- `OrderRow` = `{ id, number, name, sentAt, total, status, deliveryDay | null }`; `name` is the other side.
- `OrderBase` = `OrderRow` + `{ version, payment, lines: OrderLine[], returnReason | null }`.
- `ShopOrder` = `OrderBase` + `{ firm: { name, phone }, shop: { name, phone, address }, can: { change, cancel } }`.
- `FirmOrder` = `OrderBase` + `{ firm: { name, phone }, shop: { name, phone, address, lat, lng, photoId }, can: { accept, day, return }, days: { first, last } | null }`.
- `OrderDraft` = `{ id, number, version, payment, payments: Payment[], lines: { id, name, unit, quantity, photoId, now: { price, piecesPerBox } | null, oldPrice?, oldPieces? }[] }`; `now: null` means «Дигар нест».
- `Notice` = `{ id, code, orderId, number, name, day?, reason?, createdAt, read }`.
- `Basket` of 003 gains `payments: Payment[]`.
- `Me` gains `blockReason | null`; for a firm `payment: { card | null, app: 'whatsapp' | 'telegram' | null, phone | null }`.

| Method and path | For | Body → result |
|---|---|---|
| PUT `/api/me/payment` | firm | `{card, app, phone}`, empty clears → `{}`; 400 П-60, П-02, П-10 |
| GET `/api/me/state` | signed in | → `{unread, blockReason \| null}` |
| POST `/api/shop/orders` | shop | `{key, firmId, payment, seen: Seen[]}` → 201 `{id, number}`; 400 П-44, П-49; 409 П-48 |
| GET `/api/shop/orders`, `/api/firm/orders` | shop, firm | → `{items: OrderRow[]}`, newest first |
| GET `/api/shop/orders/:id`, `/api/firm/orders/:id` | shop, firm | → `ShopOrder`, `FirmOrder`; 403 П-26 |
| GET `/api/shop/orders/:id/draft` | shop | → `OrderDraft`; 409 П-52 when it is not new any more |
| PUT `/api/shop/orders/:id` | shop | `{version, payment, seen: Seen[]}`, a missing line is taken out → `{changed}`; 400 П-44, П-49, П-54; 409 П-52, П-53 |
| POST `/api/shop/orders/:id/cancel` | shop | `{version}` → `{}`; 409 П-52 |
| POST `/api/firm/orders/:id/accept`, `…/day` | firm | `{version, day}` → `{}`; 400 П-56; 409 П-52 |
| POST `/api/firm/orders/:id/return` | firm | `{version, reason?}` → `{}`; 400 П-38; 409 П-52 |
| GET `/api/notices` | firm, shop | → `{items: Notice[]}`, newest first |
| POST `/api/notices/read` | firm, shop | `{lastId}` → `{}` |
| POST `/api/admin/accounts/:id/block` | admin | `{reason}` → `{}`; 400 П-59, П-38 |
| POST `/api/admin/accounts/:id/unblock` | admin | → `{}` |
| GET `/api/admin/accounts/:id/months` | admin | → `{items: {month: 'YYYY-MM', orders, shops}[]}`, newest first |
| GET `/api/files/:id` | signed in | also: a shop the photos in its orders, a firm the shop photo of its orders |

Blocking and unblocking twice change nothing and answer `{}`. A refusal because of a block carries `reason: 'blocked'`.
Open to blocked accounts: `/api/me…`, `/api/auth/…`, `/api/files/:id`, `/api/notices…`, the firm's own `/api/products…`, `/api/firm/orders…`, and of the shop's routes reading, `draft`, changing and cancelling orders; not sending.

**Tables** (one migration)
- `accounts`: status also `blocked`; new `block_reason`, `card_number`, `contact_app`, `contact_phone`.
- `orders`: id, number (unique), shop_id, firm_id, send_key (unique with shop_id), status, payment, total (bigint), version, sent_at, accepted_on, delivery_day, return_reason, done_at; CHECK on status, payment and number; indexes (shop_id, sent_at), (firm_id, sent_at).
- `order_lines`: id, order_id (cascade), place, product_id (null when deleted), photo_id → files, name, code, unit, pieces_per_box, quantity, price; CHECK on unit and quantity.
- `notices`: id, account_id, order_id, code, day, reason, created_at, read_at; index (account_id, created_at).

**Pages:** `/orders`, `/orders/[id]`, `/orders/[id]/change`, `/notices`, `/blocked`. Menu: shop «Фирмаҳо», «Корзина», «Заявкаҳо», «Профил»; firm «Заявкаҳо», «Каталог», «Профил»; the bell stands at the top.

No new package and no new setting.

## Files
Create: `src/contracts/order.ts`, `src/api/orders/`, `src/api/notices/`, `src/api/admin/blocking.ts`, `src/api/admin/months.ts`, `src/api/me/payment.ts`, `src/web/app/orders/`, `src/web/app/notices/`, `src/web/app/blocked/`, `src/web/ui/bell.tsx`, tests, two ADRs.
Modify: messages, schema, access guard, login, reset, registration, files, products (removing photos), basket answer and page, menu, profile, admin pages, texts, styles, tests named under Risks.

## Tasks
API tests are in `src/api/test/`, browser tests in `e2e/`.

- [x] T1 — Contracts: messages П-48 … П-70 in tg and ru, payments, card number, delivery days, order views · AC: 004-AC2, 004-AC31 · files: src/contracts/messages.ts, src/contracts/messages.test.ts, src/contracts/order.ts, src/contracts/order.test.ts, src/contracts/shop.ts, src/contracts/index.ts
- [x] T2 — Tables and migration; status `blocked` in the guard with `@AllowBlocked()`, in login, reset and registration; test helpers · AC: 004-AC51, 004-AC52, 004-AC57 · files: src/api/db/schema.ts, src/api/db/migrations/, src/api/access/decorators.ts, src/api/access/access.guard.ts, src/api/errors.ts, src/api/auth/auth.controller.ts, src/api/auth/reset.ts, src/api/auth/reset.controller.ts, src/api/register/register.controller.ts, src/api/register/register.service.ts, src/api/me/me.controller.ts, src/api/files/files.controller.ts, src/api/products/products.controller.ts, src/api/test/fixtures.ts, src/api/test/harness.ts, src/api/test/routes.ts, src/api/test/blocked-access.test.ts
- [x] T3 — The firm's card and WhatsApp or Telegram number: keep, show to itself, clear, refuse wrong ones · AC: 004-AC1, 004-AC2, 004-AC3 · files: src/api/me/payment.ts, src/api/me/me.controller.ts, src/api/app.module.ts, src/api/test/payment-details.test.ts
- [x] T4 — Send an order from a basket: payments offered, copy, number, basket emptied, «Дигар нест» stays, differences, repeated sending, failure · AC: 004-AC5, 004-AC6, 004-AC7, 004-AC8, 004-AC9, 004-AC10, 004-AC11, 004-AC12, 004-AC13 · files: src/api/orders/send.ts, src/api/orders/shop-orders.controller.ts, src/api/shop/basket.ts, src/api/app.module.ts, src/api/test/order-kit.ts, src/api/test/order-send.test.ts
- [x] T5 — Read orders: lists and one order for each side, foreign orders refused · AC: 004-AC14, 004-AC15, 004-AC16, 004-AC19, 004-AC20, 004-AC59 · files: src/api/orders/read.ts, src/api/orders/shop-orders.controller.ts, src/api/orders/firm-orders.controller.ts, src/api/app.module.ts, src/api/test/order-read.test.ts
- [x] T6 — The copy survives the product: photos stay while an order uses them, files open for the two sides only · AC: 004-AC17, 004-AC61 · files: src/api/products/products.service.ts, src/api/files/unused.ts, src/api/files/files.controller.ts, src/api/shop/visible.ts, src/api/test/order-files.test.ts
- [x] T7 — The shop changes a new order: draft at today's prices, save, gone products, nothing changed, nothing left, differences · AC: 004-AC21, 004-AC22, 004-AC23, 004-AC24, 004-AC25, 004-AC26, 004-AC27, 004-AC28 · files: src/api/orders/change.ts, src/api/orders/shop-orders.controller.ts, src/api/app.module.ts, src/api/test/order-change.test.ts
- [x] T8 — Status changes: accept, other day, return, cancel new, cancel after the promised day, two people at once, final statuses · AC: 004-AC29, 004-AC30, 004-AC31, 004-AC33, 004-AC34, 004-AC35, 004-AC36, 004-AC37, 004-AC38, 004-AC39, 004-AC40, 004-AC41 · files: src/api/orders/answers.ts, src/api/orders/shop-orders.controller.ts, src/api/orders/firm-orders.controller.ts, src/api/app.module.ts, src/api/test/order-answers.test.ts
- [x] T9 — Notifications: written with every change, list, unread count, read up to the shown one · AC: 004-AC42, 004-AC43, 004-AC44, 004-AC45, 004-AC47 · files: src/api/notices/notices.ts, src/api/notices/notices.controller.ts, src/api/me/me.controller.ts, src/api/orders/send.ts, src/api/orders/change.ts, src/api/orders/answers.ts, src/api/app.module.ts, src/api/test/notices.test.ts
- [x] T10 — The admin blocks and unblocks: reason, new orders cancelled, other side notified, catalogue hidden, accepted orders go on, list «Маҳкам» · AC: 004-AC36, 004-AC48, 004-AC49, 004-AC50, 004-AC53, 004-AC54, 004-AC55, 004-AC56 · files: src/api/admin/blocking.ts, src/api/admin/admin.controller.ts, src/api/admin/queries.ts, src/api/app.module.ts, src/api/test/blocking.test.ts
- [x] T11 — Numbers of the month for the admin · AC: 004-AC58 · files: src/api/admin/months.ts, src/api/admin/admin.controller.ts, src/api/app.module.ts, src/api/test/months.test.ts
- [x] T12 — Profile of a firm: form for card and WhatsApp or Telegram · AC: 004-AC1, 004-AC2, 004-AC3 · files: src/web/app/profile/page.tsx, src/web/app/profile/payment.tsx, src/web/lib/server-api.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/payment-details.spec.ts
- [x] T13 — Basket: choice of payment and «Фиристодан» with all messages · AC: 004-AC4, 004-AC5, 004-AC6, 004-AC7, 004-AC8, 004-AC9, 004-AC10, 004-AC11, 004-AC12, 004-AC13 · files: src/web/app/basket/[firm]/lines.tsx, src/web/app/basket/[firm]/send-order.tsx, src/web/ui/payment-choice.tsx, src/web/ui/basket-now.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/fixtures.ts, e2e/order-send.spec.ts
- [x] T14 — «Заявкаҳо» in the menu, list, накладной for both sides, printing; then STOP: show the owner the basket with sending, the list and the накладной at 390 and 1440 px and on paper, and write the answer in the Log · AC: 004-AC14, 004-AC15, 004-AC16, 004-AC17, 004-AC18, 004-AC19, 004-AC20 · files: src/web/app/orders/page.tsx, src/web/app/orders/loading.tsx, src/web/app/orders/[id]/page.tsx, src/web/app/orders/[id]/note.tsx, src/web/ui/app-shell.tsx, src/web/ui/icons.tsx, src/web/ui/order-status.tsx, src/web/lib/server-api.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/orders.spec.ts
- [x] T15 — Page for changing a new order · AC: 004-AC21, 004-AC22, 004-AC23, 004-AC24, 004-AC25, 004-AC26, 004-AC27, 004-AC28, 004-AC41 · files: src/web/app/orders/[id]/change/page.tsx, src/web/app/orders/[id]/change/form.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/order-change.spec.ts
- [x] T16 — Actions on the order page: accept with a day, credit note, other day, return, cancel, changed meanwhile · AC: 004-AC29, 004-AC30, 004-AC31, 004-AC32, 004-AC33, 004-AC34, 004-AC35, 004-AC36, 004-AC37, 004-AC38, 004-AC39, 004-AC40, 004-AC41 · files: src/web/app/orders/[id]/shop-actions.tsx, src/web/app/orders/[id]/firm-actions.tsx, src/web/app/orders/[id]/page.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/order-answers.spec.ts
- [x] T17 — The bell with its number and the page of notifications · AC: 004-AC42, 004-AC43, 004-AC44, 004-AC45, 004-AC46, 004-AC47 · files: src/web/ui/bell.tsx, src/web/ui/app-shell.tsx, src/web/ui/icons.tsx, src/web/app/notices/page.tsx, src/web/app/notices/read.tsx, src/web/app/notices/loading.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/notices.spec.ts
- [x] T18 — Admin: block, unblock, list «Маҳкам», numbers of the month; a blocked person's pages · AC: 004-AC48, 004-AC49, 004-AC50, 004-AC51, 004-AC52, 004-AC53, 004-AC54, 004-AC55, 004-AC56, 004-AC57, 004-AC58 · files: src/web/app/admin/requests/page.tsx, src/web/app/admin/requests/[id]/page.tsx, src/web/app/admin/requests/[id]/answer.tsx, src/web/app/admin/requests/[id]/block.tsx, src/web/app/admin/requests/[id]/months.tsx, src/web/lib/requests.ts, src/web/app/blocked/page.tsx, src/web/app/home/page.tsx, src/web/lib/server-api.ts, src/web/ui/send.tsx, src/web/ui/app-shell.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/blocking.spec.ts
- [x] T19 — Must NOT sweep: other people's orders and notices, wrong role, visitor and unapproved, shop data and documents, card number in no answer for a shop or the admin, no order contents for the admin, a sent price never counts, text is not run as code, widths 390 … 1440 with 100-character names · AC: 004-AC59, 004-AC60, 004-AC61, 004-AC62, 004-AC63 · files: src/api/test/must-not.test.ts, src/api/test/access.test.ts, e2e/order-safety.spec.ts, e2e/widths.spec.ts

## Coverage matrix
"unit" = Vitest on `src/contracts`. "api" = Vitest against the real API and a real PostgreSQL, with a fake clock. "e2e" = Playwright in Chrome, with a screenshot.

| AC | Task | Proven by |
|---|---|---|
| 004-AC1 | T3, T12 | api `[004-AC1] kept, shown to the firm, cleared by an empty field`; e2e `[004-AC1]` |
| 004-AC2 | T1, T3, T12 | unit `[004-AC2] 16 digits, with or without spaces`; api and e2e `[004-AC2] P60` |
| 004-AC3 | T3, T12 | api `[004-AC3] wrong number, no app chosen`; e2e `[004-AC3] P02 and P10` |
| 004-AC4 | T13 | e2e `[004-AC4] two payments, none chosen, the send button` |
| 004-AC5 | T4, T13 | api `[004-AC5] card only with both numbers`; e2e `[004-AC5]` |
| 004-AC6 | T4, T13 | api `[004-AC6] one order at today's prices, its lines leave the basket`; e2e `[004-AC6] P50` |
| 004-AC7 | T4, T13 | api `[004-AC7] no payment, card taken away meanwhile`; e2e `[004-AC7] P49` |
| 004-AC8 | T4, T13 | api `[004-AC8] a gone product stays in the basket`; e2e `[004-AC8] P51` |
| 004-AC9 | T4, T13 | api `[004-AC9] only gone products: refused`; e2e `[004-AC9] no button` |
| 004-AC10 | T4, T13 | api `[004-AC10] other price, pieces, quantity, gone or returned product`; e2e `[004-AC10] P48 and the basket as it is` |
| 004-AC11 | T4, T13 | api `[004-AC11] a wrong quantity`; e2e `[004-AC11] P44, a number just typed is sent` |
| 004-AC12 | T4, T13 | api `[004-AC12] one key, also at the same moment, one order`; e2e `[004-AC12] double tap and a lost answer` |
| 004-AC13 | T4, T13 | api `[004-AC13] a failure leaves the basket and no order`; e2e `[004-AC13] P28 and P27, the choice stays` |
| 004-AC14 | T5, T14 | api `[004-AC14] all data of the order for both sides`; e2e `[004-AC14]` |
| 004-AC15 | T5, T14 | api `[004-AC15] the shop's place, phone and photo`; e2e `[004-AC15]` |
| 004-AC16 | T5, T14 | api `[004-AC16] the firm's name and phone, also when blocked`; e2e `[004-AC16]` |
| 004-AC17 | T6, T14 | api `[004-AC17] changed, hidden, new photo, deleted: the order is the same`; e2e `[004-AC17] the photo is still shown` |
| 004-AC18 | T14 | e2e `[004-AC18] print opens, print view has both sides and no menu` |
| 004-AC19 | T5, T14 | api `[004-AC19] own orders, newest first`; e2e `[004-AC19] shop and firm` |
| 004-AC20 | T5, T14 | api `[004-AC20] no orders is not an error`; e2e `[004-AC20] P14` |
| 004-AC21 | T7, T15 | api `[004-AC21] today's price, old price and pieces named`; e2e `[004-AC21] P42 and P45` |
| 004-AC22 | T7, T15 | api `[004-AC22] same number, new lines, payment and sum`; e2e `[004-AC22] P68` |
| 004-AC23 | T7, T15 | api `[004-AC23] a gone product leaves the order, also without other changes`; e2e `[004-AC23] P41 and P51` |
| 004-AC24 | T7, T15 | api `[004-AC24] nothing changed: old price stays, no notification`; e2e `[004-AC24]` |
| 004-AC25 | T7, T15 | api `[004-AC25] nothing left`; e2e `[004-AC25] P54` |
| 004-AC26 | T7, T15 | api and e2e `[004-AC26] P44` |
| 004-AC27 | T7, T15 | api `[004-AC27] price, pieces or product changed while open`; e2e `[004-AC27] P53, typed quantities stay` |
| 004-AC28 | T7, T15 | api `[004-AC28] the firm took its card away`; e2e `[004-AC28] P49` |
| 004-AC29 | T8, T16 | api `[004-AC29] a new order is cancelled`; e2e `[004-AC29] after P55` |
| 004-AC30 | T8, T16 | api `[004-AC30] accepted with a day`; e2e `[004-AC30] both sides see it` |
| 004-AC31 | T1, T8, T16 | unit `[004-AC31] first and last day`; api `[004-AC31] no day, yesterday, the eighth day, also around midnight in Dushanbe`; e2e `[004-AC31] P56` |
| 004-AC32 | T16 | e2e `[004-AC32] P69 only for credit` |
| 004-AC33 | T8, T16 | api `[004-AC33] another day until the promised day ends`; e2e `[004-AC33]` |
| 004-AC34 | T8, T16 | api `[004-AC34] the day after: P52`; e2e `[004-AC34] not offered` |
| 004-AC35 | T8, T16 | api `[004-AC35] new and accepted, with and without a reason`; e2e `[004-AC35] P57, the reason on both sides` |
| 004-AC36 | T8, T10, T16 | api `[004-AC36] 500 characters pass, 501 do not`, for a return and a block; e2e `[004-AC36] P38` |
| 004-AC37 | T8, T16 | api `[004-AC37] cancelled after the promised day`; e2e `[004-AC37]` |
| 004-AC38 | T8, T16 | api `[004-AC38] on the promised day: P52`; e2e `[004-AC38] not offered` |
| 004-AC39 | T8, T16 | api `[004-AC39] an old version and two actions at the same moment`; e2e `[004-AC39] the firm accepts while the shop changes: P52` |
| 004-AC40 | T8, T16 | api `[004-AC40] every action on a cancelled and a returned order`; e2e `[004-AC40] no buttons` |
| 004-AC41 | T8, T15, T16 | api `[004-AC41] a failure changes nothing`; e2e `[004-AC41] P28 and P27, typed data stays` |
| 004-AC42 | T9, T17 | api `[004-AC42] sent, changed, cancelled`; e2e `[004-AC42]` |
| 004-AC43 | T9, T17 | api `[004-AC43] accepted, other day, returned with and without a reason`; e2e `[004-AC43]` |
| 004-AC44 | T9, T17 | api `[004-AC44] the number of unread`; e2e `[004-AC44] the number grows within a minute without reloading` |
| 004-AC45 | T9, T17 | api `[004-AC45] own ones, newest first; read up to the shown one`; e2e `[004-AC45]` |
| 004-AC46 | T17 | e2e `[004-AC46] opens the order as it is now` |
| 004-AC47 | T9, T17 | api `[004-AC47] none is not an error`; e2e `[004-AC47] P14` |
| 004-AC48 | T10, T18 | api `[004-AC48] new orders cancelled, accepted stay; also an order sent at the same moment; the number cannot register again`; e2e `[004-AC48] after P70` |
| 004-AC49 | T10, T18 | api and e2e `[004-AC49] P59` |
| 004-AC50 | T10, T18 | api `[004-AC50] P67 for the other side, without the reason`; e2e `[004-AC50]` |
| 004-AC51 | T2, T18 | api `[004-AC51] signs in, sees the reason; open routes are the written list`; e2e `[004-AC51] P58 on every page` |
| 004-AC52 | T2, T18 | api `[004-AC52] catalogue, basket and sending are refused`; e2e `[004-AC52] orders first, P58 instead of firms and basket` |
| 004-AC53 | T10, T18 | api `[004-AC53] gone from the list, P40, lines are «Дигар нест», no new order`; e2e `[004-AC53]` |
| 004-AC54 | T10, T18 | api `[004-AC54] accepted orders go on for both sides`; e2e `[004-AC54]` |
| 004-AC55 | T10, T18 | api `[004-AC55] everything is back, cancelled orders stay cancelled`; e2e `[004-AC55]` |
| 004-AC56 | T10, T18 | api `[004-AC56] the list with reasons`; e2e `[004-AC56] and P14` |
| 004-AC57 | T2, T18 | api `[004-AC57] a blocked account gets a code and a new password`; e2e `[004-AC57]` |
| 004-AC58 | T11, T18 | api `[004-AC58] by the month of «Успешно» in Dushanbe, different shops, this month also with 0`; e2e `[004-AC58]`, both with «Успешно» orders put straight into the database |
| 004-AC59 | T5, T19 | api `[004-AC59] someone else's order and notices, also for the admin`; e2e `[004-AC59]` |
| 004-AC60 | T19 | api `[004-AC60] a visitor, a pending and a rejected account`; e2e `[004-AC60]` |
| 004-AC61 | T6, T19 | api `[004-AC61] photo of a shop without an order, documents of any shop` |
| 004-AC62 | T19 | api `[004-AC62] blocking and months for everyone but the admin` |
| 004-AC63 | T19 | api `[004-AC63] every action of the other role, also on an own order` |

## Risks
- **Earlier tests change on purpose.** The table of messages has 70 rows instead of 47, the admin has a fourth list (`[001-AC27]`), the menu has one more item, a basket answer has `payments`, and a deleted product's photo file stays when an order uses it (`[002-AC27]` keeps its case without an order). Each changed test is listed in the report as ↔.
- **Registration today treats every status but «waiting» and «approved» as «may register again»** and then deletes the account. With `blocked` that would delete a firm with its orders; T2 closes it first, before any account can be blocked.
- **The bell asks the API on every page,** so earlier browser tests that cut or count requests may notice it. They must stay green without loosening what they prove.
- **Five places in the phone's bottom bar** for a shop (four pages and sign out) at 390 px: checked in T14 and in `widths`.
- **Until 005 no order can become «Успешно»**: the numbers of the month are proven with rows put into the database, and are 0 on the site.
- **The firm takes its card away after a «ба карта» order:** 006 must decide what the shop sees (noted in CR-004).
- **900 000 order numbers** are enough for years at the expected size; a longer number would be a small change.
- **Printing on a real printer** is not tested, only the print view in Chrome.
- **Long lists** of orders and notifications have no pages; with 20–50 orders a month per firm this is fine for the first year.

## Log
- 2027-01-01 — created.
- 2027-01-01 — T7: `PUT /api/shop/orders/:id` also takes `gone: string[]`, the lines the screen showed as «Дигар нест»; without it a product that came back between opening and saving cannot be told from one the shop removed (D3).
- 2027-01-01 — T14 STOP: the owner saw the basket, the list and the накладной (390, 1440 px, paper) and answered «Маъқул, давом деҳ».
- 2027-01-01 — Tests changed after their red commit: [004-AC31] (P56 names the last day), [004-AC54] (the promised day was over, so «Рӯзи дигар» is rightly not offered), [004-AC45] (the fixture wrote microseconds, which the API never does), [004-AC60], [004-AC61] e2e (wrong expectations of the test itself).
- 2027-01-01 — T18, T19: [004-AC53] e2e and the API sweep [004-AC59] … [004-AC63] passed before new code: T2–T11 already covered them.
