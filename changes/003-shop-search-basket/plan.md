---
status: approved
change: "003"
spec: changes/003-shop-search-basket/spec.md
created: 2026-12-31
---

# 003 — Plan

## Approach
The API owns every rule: which products are visible, today's price, the sums, whose line it is. The site shows screens and calls it.
Shops get their own routes and answers under `/api/shop`, so nothing of a firm's private view can slip out.
The basket is lines in the database; prices are read from the products each time, so a changed price or an ended discount needs no extra work.
The API is built and tested first (T1–T7), then the screens (T8–T13), then a sweep of the Must NOT list (T14).
The look, the product card, the search field and the scanner of 002 are reused. After the firm list, the catalogue, the product page and the basket exist (T12), work stops until the owner has seen them.

## Decisions
- **D1 — The basket** is a table of lines that follow the live product → [ADR-0008](../../docs/adr/0008-basket-lines-on-the-server.md).
- **D2 — Shop routes** are separate and have their own views → [ADR-0009](../../docs/adr/0009-shop-routes-with-their-own-views.md).
- **D3 — «Visible» is written once** (firm approved and product not hidden) and used by lists, search, scan, product page, basket and files. A hidden, deleted, foreign or invented product id gets the same 404 П-31; a firm that is unknown or not approved gets 404 П-40 (AC12, AC14, AC35).
- **D4 — The price seen on the screen** is sent with an add or a quantity change and kept in the line. It is compared with today's price for П-42 and never used in a sum (Must NOT). The number of pieces per box is treated the same way for П-45. Changing the quantity on a page with an old price therefore keeps the notice, as the glossary of the spec asks.
- **D5 — One tap, one add (AC19).** The product page makes a random key; the API records it in the same transaction as the add. A repeat with the same key changes nothing and gets the same answer. After П-43, or when unit or quantity is changed, the page makes a new key. Keys older than a day are deleted on the shop's next add.
- **D6 — After a lost answer** the page reads the basket again and shows «Дар корзина: 5 коробка» beside the button. Why: on slow internet the add may have worked although the screen says П-28, and the shop must see that before adding again.
- **D7 — Adding is one database statement** (insert, or add to the existing line while the sum stays within 10 000), so two devices adding at once lose nothing. The product row is locked for that moment, so a product cannot be hidden or deleted in between.
- **D8 — A line is addressed by its own id.** A line of another shop is refused with 403 П-26 (AC33); a line that no longer exists gets 409 П-41 and the page shows the basket as it is now (AC39). There is no route that takes a shop's id, so another shop's basket cannot be asked for. Removing a line that is already gone counts as done.
- **D9 — A gone product shows the name the shop last saw,** no picture and no price. Why: a new name given after hiding must not leak (Must NOT). For the shop, a hidden and a deleted product look the same.
- **D10 — Alphabet:** the database sorts names with the collation `und-x-icu`. Why: checked on 2026-12-31, the default order puts Ғ, Қ, Ҳ, Ҷ, Ӯ after Я; this one gives Г Ғ, К Қ, У Ӯ, Х Ҳ, Ч Ҷ.
- **D11 — After signing in, setting or resetting a password** the site opens `/home`, which sends each role to its own first page: shop → firms, firm → profile, admin → requests. Why: one place decides (AC5), and the login answers stay as they are.
- **D12 — Quantity in the basket is saved at once** by «−», «+», Enter or leaving the field. One request per line runs at a time and the last typed number wins; there is no save button to forget.

Technical details not in the spec, for the owner to accept with this plan:
- Search runs on Enter or the search button, as in 002.
- Lists have no pages; pictures load while scrolling.
- Quantity starts at 1. Spaces inside the number are allowed («1 000»).
- A tap on the firm's number starts a phone call on a phone.
- The product page says how much of this product is already in the basket.

## Contracts
**Messages:** П-40 … П-47 in `messages.ts`; `{нарх}` → `{price}`, `{нав}` → `{new}`, `{пештара}` → `{old}`, `{шумора}` → `{count}`.

**`src/contracts/shop.ts`** (prices in dirams)
- `UNITS = ['box', 'piece']`, `Unit`, `MAX_QUANTITY = 10 000`, `parseQuantity(text): number | null`.
- `ShopProduct` = `ProductView` without `hidden` and `createdAt`; `unitPrice(product, unit): number | null` (a discount counts for the box).
- `ShopFirm` = `{ id, name, logoId | null }`; `ShopFirmPage` = `{ firm: ShopFirm & { phone }, items: ShopProduct[] }`.
- `BasketLine` = `{ id, unit, quantity, name, product: { id, photoId, price, sum, piecesPerBox } | null, oldPrice?, oldPieces? }`; `product: null` means «Дигар нест».
- `Basket` = `{ firm: ShopFirm, lines: BasketLine[], total }`; `BasketSummary` = `{ firm: ShopFirm, lines: number, total }`.

| Method and path (all `@Shop()`) | Body → result |
|---|---|
| GET `/api/shop/firms?q=` | → `{items: ShopFirm[]}`, by the alphabet |
| GET `/api/shop/firms/:id?q=` | → `ShopFirmPage`, newest product first; 404 П-40 |
| GET `/api/shop/firms/:id/by-code?code=` | → `{id: string \| null}`; 404 П-40 |
| GET `/api/shop/products/:id` | → `{product, firm: ShopFirm, inBasket: {box, piece}}`; 404 П-31 |
| POST `/api/shop/lines` | `{key, productId, unit, quantity, seenPrice, seenPieces}` → 201 `{quantity}` of the line; 400 П-44, П-46; 409 П-41, П-47 |
| PUT `/api/shop/lines/:id` | `{quantity, seenPrice, seenPieces}` → `Basket`; 400 П-44; 409 П-41; 403 П-26 |
| DELETE `/api/shop/lines/:id` | → `{}`; 403 П-26 |
| GET `/api/shop/baskets` | → `{items: BasketSummary[]}`, by the alphabet |
| GET `/api/shop/baskets/:firmId` | → `Basket`, also with no lines; 404 П-40 |
| GET `/api/files/:id` (signed in, as before) | a shop also gets the photo of a visible product and the logo of an approved firm |

**Tables** (one migration)
- `basket_lines`: id, shop_id → accounts, firm_id → accounts, product_id → products (null when deleted), unit, quantity, seen_price, seen_pieces, name, created_at. Unique `(shop_id, product_id, unit)`; CHECK on unit and on quantity 1 … 10 000; index `(shop_id, firm_id, created_at)`.
- `basket_adds`: shop_id, key, created_at; primary key `(shop_id, key)`.

**Pages:** `/home` · `/firms`, `/firms/[id]`, `/firms/[id]/[product]` · `/basket`, `/basket/[firm]`. Menu of a shop: «Фирмаҳо», «Корзина», «Профил».

No new package and no new setting.

## Files
Create: `src/contracts/shop.ts`, `src/api/shop/`, `src/web/app/home/`, `src/web/app/firms/`, `src/web/app/basket/`, `src/web/ui/search.tsx`, `src/web/ui/quantity.tsx`, tests, two ADRs.
Modify: messages, schema, access mark and guard, files controller, menu, product card, login screens, texts, styles, tests named under Risks.

## Tasks
API tests are in `src/api/test/`, browser tests in `e2e/`.

- [x] T1 — Contracts: messages П-40 … П-47 in tg and ru, units, quantity, price of a unit, shop views · AC: 003-AC18, 003-AC36 · files: src/contracts/messages.ts, src/contracts/messages.test.ts, src/contracts/shop.ts, src/contracts/shop.test.ts, src/contracts/index.ts
- [x] T2 — Tables and migration, `@Shop()` access mark, test helpers · AC: 003-AC32 · files: src/api/db/schema.ts, src/api/db/migrations/, src/api/access/decorators.ts, src/api/access/access.guard.ts, src/api/test/routes.ts, src/api/test/access.test.ts, src/api/test/fixtures.ts
- [x] T3 — Firms and visible products for a shop: list, alphabet, search, find by code, one product · AC: 003-AC1, 003-AC2, 003-AC4, 003-AC6, 003-AC7, 003-AC8, 003-AC9, 003-AC10, 003-AC11, 003-AC12, 003-AC14, 003-AC35 · files: src/api/shop/visible.ts, src/api/shop/firms.ts, src/api/shop/shop.controller.ts, src/api/products/view.ts, src/api/app.module.ts, src/api/test/shop-catalogue.test.ts
- [x] T4 — Pictures of visible products and logos of approved firms open for shops, all others stay closed · AC: 003-AC34 · files: src/api/files/files.controller.ts, src/api/shop/visible.ts, src/api/test/shop-files.test.ts, src/api/test/pictures.test.ts, src/api/test/logo.test.ts, src/api/test/must-not.test.ts
- [x] T5 — Add to the basket: unit, quantity, sum of a line, limit, repeated sending, a product gone meanwhile · AC: 003-AC15, 003-AC16, 003-AC17, 003-AC18, 003-AC19, 003-AC20, 003-AC36, 003-AC37 · files: src/api/shop/basket.ts, src/api/shop/shop.controller.ts, src/api/app.module.ts, src/api/test/basket-add.test.ts
- [x] T6 — Read baskets: list, one basket, today's price, notices, gone and returned products · AC: 003-AC21, 003-AC22, 003-AC23, 003-AC26, 003-AC27, 003-AC28, 003-AC29, 003-AC30, 003-AC38 · files: src/api/shop/basket.ts, src/api/shop/shop.controller.ts, src/api/test/basket-read.test.ts
- [x] T7 — Change and remove a line, a line of another shop, a line gone meanwhile, nothing changed after a failure · AC: 003-AC18, 003-AC24, 003-AC25, 003-AC31, 003-AC33, 003-AC39 · files: src/api/shop/basket.ts, src/api/shop/shop.controller.ts, src/api/test/basket-change.test.ts
- [x] T8 — Menu of a shop, first page by role, list of firms with search · AC: 003-AC1, 003-AC2, 003-AC3, 003-AC4, 003-AC5 · files: src/web/ui/app-shell.tsx, src/web/ui/icons.tsx, src/web/ui/loading.tsx, src/web/ui/search.tsx, src/web/app/catalogue/search.tsx, src/web/app/catalogue/page.tsx, src/web/app/home/page.tsx, src/web/app/firms/page.tsx, src/web/app/firms/loading.tsx, src/web/app/login/flow.tsx, src/web/app/forgot/flow.tsx, src/web/app/password/first-password.tsx, src/web/app/profile/page.tsx, src/web/lib/server-api.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/firms.spec.ts, e2e/empty-list.first.ts, e2e/login.spec.ts, e2e/full-walk.spec.ts
- [x] T9 — Page of a firm: logo, name, phone, products, discount, search, scan, refused camera, unknown firm · AC: 003-AC6, 003-AC7, 003-AC8, 003-AC10, 003-AC11, 003-AC12, 003-AC13, 003-AC35 · files: src/web/app/firms/[id]/page.tsx, src/web/ui/product-card.tsx, src/web/ui/search.tsx, src/web/lib/server-api.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/firm-page.spec.ts
- [x] T10 — Product page with unit, quantity and «Ба корзина», all messages, repeated tap, typed data kept after a failure · AC: 003-AC7, 003-AC9, 003-AC14, 003-AC15, 003-AC16, 003-AC17, 003-AC18, 003-AC19, 003-AC20, 003-AC31, 003-AC36, 003-AC37 · files: src/web/app/firms/[id]/[product]/page.tsx, src/web/app/firms/[id]/[product]/add.tsx, src/web/ui/quantity.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/fixtures.ts, e2e/basket-add.spec.ts
- [x] T11 — List of baskets · AC: 003-AC21, 003-AC22, 003-AC30 · files: src/web/app/basket/page.tsx, src/web/app/basket/loading.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/baskets.spec.ts
- [x] T12 — Basket of one firm: lines, sums, change and remove, empty basket; then STOP: show the owner the firms, a firm, a product and a basket at 390 and 1440 px and write the answer in the Log · AC: 003-AC23, 003-AC24, 003-AC25, 003-AC31, 003-AC38 · files: src/web/app/basket/[firm]/page.tsx, src/web/app/basket/[firm]/lines.tsx, src/web/ui/quantity.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/basket.spec.ts
- [ ] T13 — Notices in the basket: new price, new pieces per box, «Дигар нест», a product that came back, a line gone while the page is open · AC: 003-AC26, 003-AC27, 003-AC28, 003-AC29, 003-AC39 · files: src/web/app/basket/[firm]/lines.tsx, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/basket-notices.spec.ts
- [ ] T14 — Must NOT sweep: no page or answer for others, only name, logo and phone of a firm, hidden like unknown, a sent price never counts, nothing sent while scanning, widths 390 … 1440 with 100-character names · AC: 003-AC12, 003-AC23, 003-AC32, 003-AC33, 003-AC34 · files: src/api/test/must-not.test.ts, e2e/shop-safety.spec.ts, e2e/catalogue-safety.spec.ts, e2e/widths.spec.ts

## Coverage matrix
"unit" = Vitest on `src/contracts`. "api" = Vitest against the real API and a real PostgreSQL, with a fake clock. "e2e" = Playwright in Chrome, with a screenshot.

| AC | Task | Proven by |
|---|---|---|
| 003-AC1 | T3, T8 | api `[003-AC1] approved firms only, also without products, in the Tajik alphabet`; e2e `[003-AC1]` |
| 003-AC2 | T3, T8 | api `[003-AC2] part of the name in any case, Tajik letters too`; e2e `[003-AC2]` |
| 003-AC3 | T8 | e2e `[003-AC3] nothing found shows P40` |
| 003-AC4 | T3, T8 | api `[003-AC4] no firms is not an error`; e2e `[003-AC4] P14`, run while the database has no approved firm |
| 003-AC5 | T8 | e2e `[003-AC5] a shop lands on the firms after login, first password and reset; a firm on its profile` |
| 003-AC6 | T3, T9 | api `[003-AC6] name, logo, phone and visible products, newest first`; e2e `[003-AC6]` |
| 003-AC7 | T3, T9, T10 | api `[003-AC7] a discount until 24:00 in Dushanbe`; e2e `[003-AC7] in the list and on the product page` |
| 003-AC8 | T3, T9 | api `[003-AC8] a firm with only hidden products`; e2e `[003-AC8] the firm and P14` |
| 003-AC9 | T3, T10 | api `[003-AC9] all data of a product`; e2e `[003-AC9]` |
| 003-AC10 | T3, T9 | api `[003-AC10] part of the name or the full code, this firm only`; e2e `[003-AC10]` |
| 003-AC11 | T3, T9 | api `[003-AC11] the code leads to the product of this firm`; e2e with a fake camera `[003-AC11]` |
| 003-AC12 | T3, T9, T14 | api `[003-AC12] hidden, deleted and foreign are answered alike`; e2e `[003-AC12] P31 after search and after scan` |
| 003-AC13 | T9 | e2e `[003-AC13] refused camera shows P30, a typed code still finds the product` |
| 003-AC14 | T3, T10 | api `[003-AC14] a link to a product that is not visible`; e2e `[003-AC14]` |
| 003-AC35 | T3, T9 | api `[003-AC35] pending, rejected, unknown firm and an id of a shop`; e2e `[003-AC35] P40` |
| 003-AC15 | T5, T10 | api `[003-AC15] goes into the basket of its firm, others stay`; e2e `[003-AC15] P43` |
| 003-AC16 | T5, T10 | api `[003-AC16] a unit without a price is refused`; e2e `[003-AC16] the only unit is already chosen` |
| 003-AC36 | T1, T5, T10 | unit and api `[003-AC36] no unit`; e2e `[003-AC36] P46, nothing chosen beforehand` |
| 003-AC17 | T5, T10 | api `[003-AC17] the same unit adds up, also at the same moment, the other unit is a new line`; e2e `[003-AC17]` |
| 003-AC18 | T1, T5, T7, T10 | unit `[003-AC18] limits and wrong numbers`; api and e2e `[003-AC18]` |
| 003-AC37 | T5, T10 | api `[003-AC37] over 10 000 together changes nothing`; e2e `[003-AC37] P47` |
| 003-AC19 | T5, T10 | api `[003-AC19] one key, also at the same moment, counts once; a new key adds`; e2e `[003-AC19] double tap` |
| 003-AC20 | T5, T10 | api `[003-AC20] hidden, deleted or without this price meanwhile`; e2e `[003-AC20] P41` |
| 003-AC21 | T6, T11 | api `[003-AC21] one basket per firm, with the number of lines and the sum`; e2e `[003-AC21]` |
| 003-AC22 | T6, T11 | api `[003-AC22] no lines is not an error`; e2e `[003-AC22] P14` |
| 003-AC23 | T6, T12, T14 | api `[003-AC23] today's prices, the discount counted, a sent price ignored`; e2e `[003-AC23]` |
| 003-AC24 | T7, T12 | api `[003-AC24] a new quantity, new sums`; e2e `[003-AC24] also after quick taps` |
| 003-AC25 | T7, T12 | api `[003-AC25] a removed line, the last one ends the basket`; e2e `[003-AC25]` |
| 003-AC38 | T6, T12 | api `[003-AC38] an empty basket of a firm`; e2e `[003-AC38] P14 while another basket has lines` |
| 003-AC39 | T7, T13 | api `[003-AC39] hidden, without this price or removed elsewhere`; e2e `[003-AC39] P41 and the basket as it is now` |
| 003-AC26 | T6, T13 | api `[003-AC26] changed price, start and end of a discount, until the quantity changes`; e2e `[003-AC26] P42` |
| 003-AC27 | T6, T13 | api `[003-AC27] other pieces per box, box lines only`; e2e `[003-AC27] P45` |
| 003-AC28 | T6, T13 | api `[003-AC28] hidden, deleted or without this price: kept, not counted`; e2e `[003-AC28]` |
| 003-AC29 | T6, T13 | api `[003-AC29] shown again: the same quantity counts at today's price`; e2e `[003-AC29]` |
| 003-AC30 | T6, T11 | api `[003-AC30] the same baskets in a new session`; e2e `[003-AC30] after signing out, in another browser` |
| 003-AC31 | T7, T10, T12 | api `[003-AC31] a failed change leaves the basket as it was`; e2e `[003-AC31] P28 and P27, the typed number stays` |
| 003-AC32 | T2, T14 | api `[003-AC32] every shop route refuses a visitor, a firm and the admin`; e2e `[003-AC32] the pages too` |
| 003-AC33 | T7, T14 | api `[003-AC33] a line of another shop: P26, nothing changes` |
| 003-AC34 | T4, T14 | api `[003-AC34] picture of a hidden product, logo of a pending firm, both sizes` |

## Risks
- **Earlier tests change on purpose.** 002 proved that a shop gets no photo and no logo (`[002-AC33]` in `pictures`, `logo`, `must-not`, `catalogue-safety`), and 001 that a shop lands on its profile (`[001-AC43]`, `[001-AC45]`, `[001-AC51]` in `login`, `full-walk`). The spec changes these rules; each changed test is listed in the report as ↔, and the firm's side of them stays.
- **A lost answer followed by a changed quantity** (sent 5, no answer, changed to 7) can put 12 into the basket. D6 makes it visible; the shop corrects it in the basket.
- **`[003-AC4]` needs a database without approved firms,** while browser tests share one. It runs in the first group, one after the other with the empty admin list of 001, because its own shop would fill that list.
- **Scanning on a real phone** still waits for HTTPS, as in 002; here it is proven with the fake camera.
- **Many products or lines:** no pages in lists. With 50 firms this is fine; a catalogue of thousands of products would need a separate change.
- **Shared code of 002 moves** (search field, product card). All earlier tests must stay green after every task.

## Log
- 2026-12-31 — created.
- 2026-12-31 — T12 stop: the owner saw the firms, a firm, a product and a basket at 390 and 1440 px and asked for changes: "make the shop's pages in Instagram colours". Done as a theme of the shop's pages only (`.for-shop` in globals.css, set by app-shell.tsx); the firm's and the admin's pages stay blue.
- 2026-12-31 — the owner corrected this: they meant the way Instagram shows things, not its colours. The colours are back to Farmoish's own; the shop sees firms as round logos, a firm as a profile with a grid of photos, a product as a post. New: src/web/ui/firm-logo.tsx, the number of a firm's products on its page.
- 2026-12-31 — the owner's answer after seeing the new pages: «биё ин хел кунем, ҳозир ту каркаси проектро ба пуррагӣ бисоз» (build the whole frame of the project now). Taken as the go for T13–T14; the look can be polished later.
