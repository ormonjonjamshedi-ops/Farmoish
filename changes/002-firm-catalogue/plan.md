---
status: approved
change: "002"
spec: changes/002-firm-catalogue/spec.md
created: 2026-12-30
---

# 002 — Plan

## Approach
The API owns every rule again: whose product it is, whether a discount is still active, whether a code is taken. The site shows screens and calls it.
The rules for one product form (prices, pieces, discount, lengths) are written once in `src/contracts` and used by both, so the site marks every wrong field at once and the API refuses the same things.
The API is built and tested first (T1–T9), then the screens (T10–T15), then a sweep of the Must NOT list (T16).
The look continues the blue design the owner chose in 001. After the list and the form exist (T11), work stops until the owner has seen them.
Every AC has a test with its ID; ACs visible on screen also get a browser test that saves a screenshot.

## Decisions
- **D1 — Money** is whole dirams, not decimals → [ADR-0005](../../docs/adr/0005-money-in-whole-dirams.md).
- **D2 — Pictures** are re-encoded to a large and a small WebP, the original is dropped → [ADR-0006](../../docs/adr/0006-product-pictures-are-reencoded.md).
- **D3 — Scanner:** `zxing-wasm` on every device, served from our site → [ADR-0007](../../docs/adr/0007-barcode-reading-with-zxing-wasm.md).
- **D4 — A discount ends without a job.** The table keeps the last day as a date; each read compares it with today's date in Dushanbe (UTC+5, no summer time) by the server's clock. Why: a nightly job can fail or run late, a comparison cannot, and the phone's time zone plays no part (Must NOT).
- **D5 — An ended discount is not sent out at all.** The API answers `discount: null`, so lists, the form and later 003 cannot show it by mistake (AC19, AC39). If a form was opened on the last day and saved after midnight with the discount untouched, the discount is dropped instead of refused with П-36.
- **D6 — A save sends the whole form,** also when editing. Why: the rules look at several fields together (box price against discount, AC21, AC23), and a partial update could slip past them. Two devices editing one product: the last save wins.
- **D7 — One form, one product (AC37).** The form makes a random key when it opens; `(firm, key)` is unique. A repeat with the same key saves onto the product the first one created, so a lost answer on slow internet makes no second product and loses no later correction. After saving, the form leaves the browser history, so «Back» cannot reopen it with the old key.
- **D8 — One code, one product** is enforced by a unique index on `(firm_id, code)`; empty codes are stored as null and do not collide. П-29 carries the name and id of the firm's own product only. Codes are compared exactly, after trimming spaces at the ends.
- **D9 — Saves of one firm run one at a time** (advisory lock, as in 001), so a simultaneous second save gets П-29 rather than a database error.
- **D10 — Search is done by the database** with `lower(… collate "pg_c_utf8")`. Why: checked on 2026-12-30, the plain `lower()` of our database leaves «ҶҚӮҒҲӢ» unchanged. The text is matched literally, so `%` and `_` mean themselves.
- **D11 — New access mark `@Firm()`,** beside `@Admin()`. The existing test that walks all routes then also proves that a shop and an admin are refused on every firm route (AC34). A foreign, deleted or unknown id gives the same 403 П-26 (AC35).
- **D12 — Files:** product photos and logos live in the existing `files` table as new kinds, so the existing check «owner or admin» protects them (AC33). 003 will widen it for shops.
- **D13 — Deleting** removes the product and file rows in one transaction, then the pictures from the disk. If the disk step fails, nobody can reach the leftover file.
- **D14 — Rules also stand in the table** as CHECK constraints: at least one price, pieces exactly when there is a box price, discount below the box price and always with its last day.
- **D15 — Too-long text is refused, not cut.** The fields have no `maxlength`, because then a pasted text would be cut silently and П-38 never shown.

Technical details not in the spec, for the owner to accept with this plan:
- Farmoish keeps a reduced copy of a photo (up to 1600 px), not the original.
- Search runs on Enter or the search button, not on every letter.
- The list has no pages: all products are shown, pictures load while scrolling.
- Spaces inside a price are allowed («1 250,50»).
- The number of pieces is asked for only when a box price is typed; if the box price is removed, the number is removed too.
- The admin sees everything about a product in the list itself, there is no separate product page for the admin.

## Contracts
**Errors:** `ErrorBody` gains `params?: Record<string, string>` (П-29 `{name}`, П-38 `{max}`) and `productId?` (П-29). `{ном}` and `{шумора}` of the spec are `{name}` and `{max}` in code.

**`src/contracts/product.ts`**
- `LIMITS`: name 100, description 1000, code 200, price 1 … 99 999 999 dirams, pieces 1 … 10 000.
- `parsePrice(text): number | null` · `showPrice(dirams): string` ("1 250,50") · `dushanbeDay(date): 'YYYY-MM-DD'`.
- `checkProduct(form, today): { ok: true; value: ProductValue } | { ok: false; errors: Partial<Record<ProductField, Problem>> }`, `Problem = { code: MessageKey; params? }`.
- Fields: `photo, name, description, code, boxPrice, piecesPerBox, piecePrice, discountPrice, discountUntil`; П-32 is reported on `boxPrice`.
- `ProductView`: `{ id, name, description, code, photoId, boxPrice, piecesPerBox, piecePrice, discount: { price, until } | null, hidden, createdAt }`, prices in dirams.

| Method and path | Access | Body → result |
|---|---|---|
| GET `/api/products?q=` | firm | → `{items: ProductView[]}`, newest first; `q` = part of the name or the full code |
| GET `/api/products/by-code?code=` | firm | → `{id: string \| null}` |
| GET `/api/products/:id` | firm, own | → `ProductView` |
| POST `/api/products` | firm | multipart: fields, `photo`, `key` → 201 `{id}` |
| PUT `/api/products/:id` | firm, own | multipart: fields, `photo` optional → `{id}` |
| PUT `/api/products/:id/hidden` | firm, own | `{hidden: boolean}` → `{}` |
| DELETE `/api/products/:id` | firm, own | → `{}` |
| PUT `/api/me/logo` | firm | multipart `logo` → `{id}` |
| GET `/api/me`, GET `/api/admin/accounts/:id` | as before | a firm's answer gains `logo: {id} \| null` |
| GET `/api/admin/accounts/:id/products` | admin | approved firm → `{items: ProductView[]}` |
| GET `/api/files/:id?size=small` | owner or admin | small picture when there is one |

**Tables**
- `products`: id, firm_id → accounts, form_key, name, description, code, photo_id → files, box_price, pieces_per_box, piece_price, discount_price, discount_until (date), hidden, created_at. Unique `(firm_id, code)` and `(firm_id, form_key)`; index `(firm_id, created_at)`.
- `files`: kinds `product` and `logo` added; new column `small_name`; at most one `logo` per account (partial unique index).

**Pages:** `/catalogue`, `/catalogue/new`, `/catalogue/[id]` (firm) · `/admin/firms/[id]/catalogue` (admin). Menu of a firm: «Каталог», «Профил».

**New package:** `zxing-wasm` 3.1.9 (npm, MIT, 3.5 MB unpacked). `sharp` 0.35.6 is already installed and is only named in `src/api/package.json`. No new settings.

## Files
Create: `src/contracts/product.ts`, `src/api/products/`, `src/api/files/pictures.ts`, `src/api/files/upload.ts`, `src/api/me/logo.ts`, `src/web/app/catalogue/`, `src/web/app/admin/firms/[id]/catalogue/`, `src/web/ui/scanner.tsx`, `src/web/ui/product-card.tsx`, `src/web/ui/form.ts`, tests.
Modify: messages, schema, access guard, files controller, admin queries, `me`, shell, profile, request page, styles, ui texts.

## Tasks
API tests are in `src/api/test/`, browser tests in `e2e/`.

- [x] T1 — Contracts: messages П-29 … П-39 in tg and ru, limits, prices, Dushanbe day, the check of a product form · AC: 002-AC10, 002-AC12, 002-AC13, 002-AC14, 002-AC16, 002-AC21, 002-AC22, 002-AC23, 002-AC36, 002-AC38 · files: src/contracts/messages.ts, src/contracts/messages.test.ts, src/contracts/product.ts, src/contracts/product.test.ts, src/contracts/index.ts
- [x] T2 — Tables and migration, `@Firm()` access mark, `params` and `productId` in errors, test helpers · AC: 002-AC34 · files: src/api/db/schema.ts, src/api/db/migrations/, src/api/access/decorators.ts, src/api/access/access.guard.ts, src/api/errors.ts, src/api/test/routes.ts, src/api/test/access.test.ts, src/api/test/fixtures.ts
- [x] T3 — Pictures: read one uploaded picture, two sizes, no metadata, broken file refused, small size on the file route · AC: 002-AC11, 002-AC33 · files: package-lock.json, src/api/package.json, src/api/files/pictures.ts, src/api/files/upload.ts, src/api/files/checks.ts, src/api/files/files.controller.ts, src/api/test/pictures.test.ts
- [x] T4 — Add a product: all refusals, taken code, repeated sending, nothing left after a failure · AC: 002-AC6, 002-AC10, 002-AC12, 002-AC13, 002-AC14, 002-AC15, 002-AC16, 002-AC17, 002-AC18, 002-AC21, 002-AC22, 002-AC23, 002-AC36, 002-AC37, 002-AC38 · files: src/api/products/products.controller.ts, src/api/products/products.service.ts, src/api/app.module.ts, src/api/test/product-add.test.ts
- [x] T5 — List, search, find by code, read one product; discount end by the clock · AC: 002-AC1, 002-AC3, 002-AC4, 002-AC5, 002-AC19, 002-AC33, 002-AC35 · files: src/api/products/view.ts, src/api/products/products.service.ts, src/api/products/products.controller.ts, src/api/test/product-list.test.ts
- [x] T6 — Edit a product: new data and photo, taken code, discount changed, removed or ended · AC: 002-AC9, 002-AC15, 002-AC17, 002-AC20, 002-AC21, 002-AC35, 002-AC39 · files: src/api/products/products.service.ts, src/api/products/products.controller.ts, src/api/test/product-edit.test.ts
- [x] T7 — Hide, show and delete · AC: 002-AC24, 002-AC25, 002-AC27, 002-AC34, 002-AC35 · files: src/api/products/products.service.ts, src/api/products/products.controller.ts, src/api/test/product-state.test.ts
- [x] T8 — Firm's logo: set, replace, wrong file, in the profile and the admin's details · AC: 002-AC28, 002-AC29, 002-AC30, 002-AC33, 002-AC34 · files: src/api/me/logo.ts, src/api/me/me.controller.ts, src/api/admin/queries.ts, src/api/app.module.ts, src/api/test/logo.test.ts
- [x] T9 — Catalogue of a firm for the admin, read only · AC: 002-AC9, 002-AC31, 002-AC32, 002-AC34 · files: src/api/admin/admin.controller.ts, src/api/admin/queries.ts, src/api/test/admin-catalogue.test.ts
- [x] T10 — Firm's menu, catalogue list with prices and «Пинҳон», empty list, search field · AC: 002-AC1, 002-AC2, 002-AC3, 002-AC5 · files: src/web/ui/app-shell.tsx, src/web/ui/icons.tsx, src/web/ui/product-card.tsx, src/web/app/catalogue/page.tsx, src/web/app/catalogue/search.tsx, src/web/app/profile/page.tsx, src/web/lib/server-api.ts, src/web/lib/products.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/fixtures.ts, e2e/catalogue.spec.ts
- [x] T11 — Form for a new product, all messages, data kept after a failure; then STOP: show the owner the list and the form at 390 and 1440 px and write the answer in the Log · AC: 002-AC6, 002-AC10, 002-AC11, 002-AC12, 002-AC13, 002-AC14, 002-AC15, 002-AC16, 002-AC17, 002-AC36, 002-AC37 · files: src/web/app/catalogue/new/page.tsx, src/web/app/catalogue/product-form.tsx, src/web/ui/form.ts, src/web/ui/file-field.tsx, src/web/ui/parts.tsx, src/web/app/register/form.ts, src/web/lib/api.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/product-form.spec.ts
- [x] T12 — Product page of the firm: edit, hide, show, delete with the question П-37, a product that is no longer there · AC: 002-AC9, 002-AC24, 002-AC25, 002-AC26, 002-AC27, 002-AC35 · files: src/web/app/catalogue/[id]/page.tsx, src/web/app/catalogue/[id]/actions.tsx, src/web/app/catalogue/product-form.tsx, src/web/i18n/ui.ts, e2e/product-page.spec.ts
- [ ] T13 — Discount in the form and in the list: price, last day, crossed-out price, removal · AC: 002-AC18, 002-AC19, 002-AC20, 002-AC21, 002-AC22, 002-AC23, 002-AC38, 002-AC39 · files: src/web/app/catalogue/discount.tsx, src/web/app/catalogue/product-form.tsx, src/web/ui/product-card.tsx, src/web/lib/format.ts, src/web/i18n/ui.ts, e2e/discount.spec.ts
- [ ] T14 — Scanner: camera window in the form and in the list, refused camera, camera switched off afterwards · AC: 002-AC4, 002-AC5, 002-AC7, 002-AC8 · files: package-lock.json, src/web/package.json, src/web/ui/scanner.tsx, src/web/app/catalogue/search.tsx, src/web/app/catalogue/product-form.tsx, src/web/next.config.ts, src/web/i18n/ui.ts, src/web/app/globals.css, e2e/files/, e2e/scan.spec.ts
- [ ] T15 — Logo in the profile; the admin sees the logo, the way to the catalogue and the catalogue · AC: 002-AC28, 002-AC29, 002-AC30, 002-AC31, 002-AC32 · files: src/web/app/profile/page.tsx, src/web/app/profile/logo.tsx, src/web/ui/account-cards.tsx, src/web/lib/requests.ts, src/web/app/admin/requests/[id]/page.tsx, src/web/app/admin/firms/[id]/catalogue/page.tsx, src/web/i18n/ui.ts, e2e/logo-of-firm.spec.ts, e2e/admin-catalogue.spec.ts
- [ ] T16 — Must NOT sweep: widths 390 … 1440 with a 100-character name, name and description as plain text, no foreign data by link or from П-29, nothing sent while scanning · AC: 002-AC7, 002-AC15, 002-AC33 · files: e2e/widths.spec.ts, e2e/catalogue-safety.spec.ts, src/api/test/must-not.test.ts

## Coverage matrix
"unit" = Vitest on `src/contracts`. "api" = Vitest against the real API and a real PostgreSQL, with a fake clock. "e2e" = Playwright in Chrome, with a screenshot.

| AC | Task | Proven by |
|---|---|---|
| 002-AC1 | T5, T10 | api `[002-AC1] own products, newest first, hidden ones marked`; e2e `[002-AC1]` |
| 002-AC2 | T10 | e2e `[002-AC2] an empty catalogue shows P14 and the add button` |
| 002-AC3 | T5, T10 | api `[002-AC3] part of the name in any case, Tajik letters too, or the full code`; e2e `[002-AC3]` |
| 002-AC4 | T5, T14 | api `[002-AC4] the code leads to the own product only`; e2e with a fake camera `[002-AC4]` |
| 002-AC5 | T5, T10, T14 | api `[002-AC5] nothing found is not an error`; e2e `[002-AC5] P31 after search and after scan` |
| 002-AC6 | T4, T11 | api `[002-AC6] saved with one price, in the catalogue at once`; e2e `[002-AC6]` |
| 002-AC7 | T14, T16 | e2e with a fake camera `[002-AC7] the code fills its field, the rest stays, the camera goes off` |
| 002-AC8 | T14 | e2e `[002-AC8] refused camera shows P30, in the form and in the list` |
| 002-AC9 | T6, T9, T12 | api `[002-AC9] new data, the same for the firm and the admin`; e2e `[002-AC9]` |
| 002-AC10 | T1, T4, T11 | unit and api `[002-AC10] no photo or no name saves nothing`; e2e `[002-AC10]` |
| 002-AC11 | T3, T11 | api `[002-AC11] wrong type, broken picture, over 10 MB`; e2e `[002-AC11]` |
| 002-AC12 | T1, T4, T11 | unit and api `[002-AC12] both prices empty`; e2e `[002-AC12]` |
| 002-AC13 | T1, T4, T11 | unit `[002-AC13] limits and wrong prices`; api and e2e `[002-AC13]` |
| 002-AC36 | T1, T4, T11 | unit `[002-AC36] comma and dot give one price`; api and e2e `[002-AC36]` |
| 002-AC14 | T1, T4, T11 | unit `[002-AC14] pieces per box`; api and e2e `[002-AC14]` |
| 002-AC15 | T4, T6, T11, T16 | api `[002-AC15] a taken code, also hidden, on edit and at the same moment; another firm may use it`; e2e `[002-AC15] opens that product` |
| 002-AC16 | T1, T4, T11 | unit `[002-AC16] too long name, description, code`; api and e2e `[002-AC16]` |
| 002-AC17 | T4, T6, T11 | api `[002-AC17] a failed save leaves no product, change or file`; e2e `[002-AC17] text and photo stay in the form` |
| 002-AC37 | T4, T11 | api `[002-AC37] the same form twice, also at the same moment, is one product`; e2e `[002-AC37] double tap` |
| 002-AC18 | T4, T13 | api `[002-AC18] a discount works from the moment it is saved`; e2e `[002-AC18] old price crossed out` |
| 002-AC19 | T5, T13 | api `[002-AC19] active until 24:00 in Dushanbe, gone a second later`; e2e `[002-AC19]` |
| 002-AC20 | T6, T13 | api `[002-AC20] removed early`; e2e `[002-AC20]` |
| 002-AC21 | T1, T4, T6, T13 | unit and api `[002-AC21] not lower than the box price, also when only the box price changes`; e2e `[002-AC21]` |
| 002-AC22 | T1, T4, T13 | unit and api `[002-AC22] no last day or a past one`; e2e `[002-AC22]` |
| 002-AC23 | T1, T4, T13 | unit and api `[002-AC23] a discount without a box price`; e2e `[002-AC23]` |
| 002-AC38 | T1, T4, T13 | unit and api `[002-AC38] a last day without a price`; e2e `[002-AC38]` |
| 002-AC39 | T6, T13 | api `[002-AC39] an ended discount does not stop a save, also over midnight`; e2e `[002-AC39]` |
| 002-AC24 | T7, T12 | api `[002-AC24] hidden, all data kept`; e2e `[002-AC24]` |
| 002-AC25 | T7, T12 | api `[002-AC25] shown again with the same data`; e2e `[002-AC25]` |
| 002-AC26 | T12 | e2e `[002-AC26] P37 first, nothing deleted without a yes` |
| 002-AC27 | T7, T12 | api `[002-AC27] product and pictures gone, code free`; e2e `[002-AC27]` |
| 002-AC28 | T8, T15 | api `[002-AC28] a new logo replaces the old one`; e2e `[002-AC28]` |
| 002-AC29 | T8, T15 | api `[002-AC29] a wrong file keeps the old logo`; e2e `[002-AC29]` |
| 002-AC30 | T8, T15 | api `[002-AC30] logo in the firm's details`; e2e `[002-AC30] logo and the way to the catalogue` |
| 002-AC31 | T9, T15 | api `[002-AC31] all products with all data`; e2e `[002-AC31] nothing to change there` |
| 002-AC32 | T9, T15 | api `[002-AC32] an empty catalogue is not an error`; e2e `[002-AC32]` |
| 002-AC33 | T3, T5, T8, T16 | api `[002-AC33] visitor, shop and other firm get no product, photo or logo`; e2e `[002-AC33]` |
| 002-AC34 | T2, T7, T8, T9 | api `[002-AC34] every firm route refuses a visitor, a shop and the admin, and nothing changes` |
| 002-AC35 | T5, T6, T7, T12 | api `[002-AC35] foreign, deleted and unknown are answered alike`; e2e `[002-AC35] deleted on another device` |

## Risks
- **The camera needs HTTPS.** On the owner's computer (`localhost`) it works; on a phone it works only once the site has HTTPS. Until launch, scanning is proven with a fake camera, not on a real phone and box. Typing the code always works.
- **Real boxes are harder than test pictures:** shiny film, creased print, weak cameras. Before launch the owner should scan 10–20 real boxes.
- **`zxing-wasm` and the site's build** have not been tried together. T14 shows it; if the `.wasm` file cannot go through the bundler, it is copied to `public/` by a build step.
- **Printed and scanned code may differ:** a 12-digit UPC-A code typed by hand must match the scanned one. T14 checks EAN-13, EAN-8, UPC-A, Code 128 and QR.
- **Large pictures use memory** while being re-encoded. A 10 MB file is the limit, and pictures are processed one at a time.
- **A very large catalogue** (thousands of products) makes a long page. If a firm gets there, pages are a separate change.
- **001 code is touched:** the shared form logic, the photo field and the menu. All 001 and 009 tests must stay green after every task.
- **Disk space** on C: was about 8 GB free on 2026-12-29. This plan adds a few megabytes of packages.

## Log
- 2026-12-30 — created.
- 2026-12-30 — T11: the owner saw the list and the form at 390 and 1440 px and accepted them («Маъқул, давом деҳ»).
