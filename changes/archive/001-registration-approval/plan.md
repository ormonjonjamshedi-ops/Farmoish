---
status: approved
change: "001"
spec: changes/001-registration-approval/spec.md
created: 2026-12-29
---

# 001 — Plan

## Approach
The API (NestJS) owns every rule: codes, limits, statuses, passwords, access. The site (Next.js) shows screens and calls the API on the same origin under `/api`.
The API is built and tested first (T1–T13), because most ACs are server rules and the later mobile app reuses them.
Then the site shell and two design variants are built (T14–T15); the owner picks one, and only then are the remaining screens built (T16–T23).
SMS, time and file storage sit behind small interfaces, so tests can use a fake SMS sender and a fake clock, and the real SMS provider can be added without touching the rules.
Every AC has a test with its ID; ACs visible on screen also get a browser test in `e2e/` that saves a screenshot.

## Decisions
- **D1 — Layout:** one repository, npm workspaces `src/contracts`, `src/api`, `src/web`, `src/tools` → [ADR-0002](../../docs/adr/0002-one-repo-npm-workspaces-under-src.md).
- **D2 — Database:** PostgreSQL 18 + Drizzle → [ADR-0003](../../docs/adr/0003-postgresql-with-drizzle.md). The dev and test database is a private one in `.local/`, on `127.0.0.1:54329`. Why: the installed service needs a password that nobody should have to give us. Tried on 2026-12-29: it starts without a password in seconds.
- **D3 — Sign-in:** random session tokens in the database → [ADR-0004](../../docs/adr/0004-database-sessions-in-a-cookie.md). End times are fixed from sign-in (30 days, 12 hours), not extended by use. The cookie outlives the session, so an ended session opens the login screen (AC52, AC53), while a visitor with no session sees П-26 (AC56).
- **D4 — One row per phone number:** `accounts.phone` is unique and covers firm, shop and admin. A new form for a rejected number deletes the old row and its files and inserts a new row with a new id, in one transaction. Why: "one number = one account" is then enforced by the database, and an admin's stale page points to an id that no longer exists (→ П-19).
- **D5 — Codes:** stored as an HMAC with a server secret; requests for one number and purpose run one at a time. A request the SMS service refuses still starts the 60 s wait but does not count toward 5 (AC12, AC13). A request inside the 60 s returns the seconds left, and the site shows the code screen with the countdown.
- **D6 — Forgotten password looks the same for every number:** a code row is created for unknown numbers too, all limits count requests, and the SMS is sent after the response. Why: otherwise a message or response time reveals who is registered (AC50, AC65). Login checks a dummy hash for unknown numbers for the same reason (AC46).
- **D7 — Passwords:** hashed with argon2id. The generated password (10 characters, no look-alike letters) exists only in memory until the SMS is sent; it is never stored, returned or logged. Request bodies are never logged.
- **D8 — SMS:** interface `SmsSender`. This change ships an `outbox` sender, which writes to a local file for development and tests; the API refuses to start with it in production. The real provider needs the owner's contract and is a separate change before launch.
- **D9 — Files:** interface `FileStore`, on the server's disk outside the site's public folder, under random names. File type is read from the content, not the name. Files are served only through an access check, with `no-store`. Why disk: no extra paid service; can move to object storage later.
- **D10 — Map:** Leaflet with OpenStreetMap tiles; the tile address is configurable. Why: free, no key or card. The address is typed by hand, no address search. Google, Yandex and 2GIS need a key or a contract.
- **D11 — Closed by default:** every API route needs a session unless marked public, and admin routes need the admin role. A test walks all registered routes, so a forgotten check fails the build (AC58).
- **D12 — Message texts live once** in `src/contracts/messages.ts`, keyed by the spec's IDs (`P02` … `P28`), in tg and ru. The API returns the key, the site shows the text; SMS texts come from the same table.
- **D13 — No reliance on decorator metadata:** NestJS providers are injected by explicit token and input is checked with zod schemas from `contracts`. Why: the same code then runs under Vitest, the dev runner and `tsc` without extra plugins.
- **D14 — No Next.js `proxy.ts`:** language and access are handled in server components. Why: that layer buffers request bodies with a size limit, and the shop form can reach 40 MB.
- **D15 — Offline:** the page watches the connection, shows П-27, and blocks sending and in-app navigation, so the form stays. A small service worker shows a П-27 page when the site is opened or reloaded offline.

Technical limits not in the spec, for the owner to accept with this plan:
- After the phone is confirmed, the registration form can be sent for 2 hours; later the site shows П-03 and asks for a new code.
- After a correct forgotten-password code, or a correct admin password, the next step is open for 15 minutes; later that flow starts again.
- Rejection reason, name and address: up to 200 characters each; the field accepts no more.
- «Иҷозатдор» and «Радшуда» lists: newest decision first; no paging in this version.

## Contracts
**Errors:** `{ code: 'P02' | …, field?: string, retryAfterSec?: number }`. 400 input, 401 no session (`reason: 'none' | 'ended'`), 403 no access, 409 state conflict, 429 limit, 502 SMS refused, 500 → `P28`. An unknown id and a forbidden id give the same 403.

**Phone:** the site sends 9 digits; spaces and a leading `+992` are stripped; stored as `+992XXXXXXXXX`.

| Method and path | Access | Body → result |
|---|---|---|
| POST `/api/codes` | public | `{purpose: 'register'\|'reset', phone, lang}` → `{retryAfterSec}` |
| POST `/api/register/verify` | public | `{phone, code}` → `{state: 'form'\|'pending'\|'registered'}` + form ticket cookie |
| POST `/api/register/firm` | form ticket | `{name, lang}` → 201 |
| POST `/api/register/shop` | form ticket | multipart `name, address, lat, lng, lang, documents[1..3], photo` → 201 |
| POST `/api/auth/login` | public | `{phone, password}` → `{step: 'done'\|'set-password'\|'code'}` |
| POST `/api/auth/login/code` | login ticket | `{code}` → admin session |
| POST `/api/auth/login/code/resend` | login ticket | → `{retryAfterSec}` |
| POST `/api/auth/password` | session that must set a password | `{password, repeat}` → 204 |
| POST `/api/auth/reset/verify` | public | `{phone, code}` → 204 + reset ticket cookie |
| POST `/api/auth/reset` | reset ticket | `{password, repeat}` → session |
| POST `/api/auth/logout` | session | → 204 |
| GET `/api/me` · PUT `/api/me/lang` | session | own profile · `{lang}` |
| GET `/api/files/:id` | admin or the owning shop | file bytes |
| GET `/api/admin/accounts?status=` | admin | list |
| GET `/api/admin/accounts/:id` | admin | details, `smsFailed`, `canResend` |
| POST `/api/admin/accounts/:id/approve` | admin | `{size?: 'small'\|'large'}` → `{smsFailed}` |
| POST `/api/admin/accounts/:id/reject` | admin | `{reason}` → `{smsFailed}` |
| POST `/api/admin/accounts/:id/resend` | admin | → `{smsFailed}` |
| POST `/api/admin/firms` | admin | `{name, phone, size}` → 201 `{smsFailed}` |

**Tables**
- `accounts`: id, phone (unique), role (`firm`/`shop`/`admin`), status (`pending`/`approved`/`rejected`), name, size, address, lat, lng, reject_reason, lang (null = not chosen), password_hash, password_is_temporary, sms_state (`none`/`sending`/`sent`/`failed`), submitted_at, decided_at.
- `files`: id, account_id, kind (`document`/`photo`), mime, bytes, stored_name, original_name.
- `phone_codes`: id, phone, purpose (`register`/`reset`/`admin_login`), code_hmac, counted, wrong_tries, created_at, expires_at, used_at, cancelled_at.
- `login_attempts`: phone, wrong_in_a_row, locked_until (registered or not).
- `tickets`: token_hash, kind (`register`/`login`/`reset`), phone, expires_at, used_at.
- `sessions`: token_hash, account_id, created_at, ends_at, revoked_at.

**Interfaces:** `SmsSender.send(phone, text)` (rejects when refused or after 10 s), `Clock.now()`, `FileStore.put/open/remove`.

**SMS order:** save the new status with `sms_state = 'sending'`, commit, send, then save `sent` or `failed`. `sending` older than one minute counts as failed, so a crash never hides an unsent message.

**Settings (environment):** `DATABASE_URL`, `APP_SECRET`, `PUBLIC_URL`, `API_URL`, `FILES_DIR`, `SMS_PROVIDER`, `MAP_TILES_URL`. Development has built-in defaults; production refuses to start without `APP_SECRET`, `DATABASE_URL` and a real `SMS_PROVIDER`. Listed in `README.md`, because `.env*` files are the owner's.

## Files
All new except `.gitignore`: root `package.json`, `package-lock.json`, `tsconfig.base.json`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `README.md`; everything under `src/` and `e2e/`.

## Tasks
API tests are in `src/api/test/`, browser tests in `e2e/`. Browser tests run in parallel, each with its own phone numbers.

- [x] T1 — Workspaces, TypeScript, lint, Vitest, private PostgreSQL script, message table in tg and ru; then show the owner the `commands` block for `workflow.config.json` (only the owner edits it) · AC: 001-AC3 · files: package.json, package-lock.json, tsconfig.base.json, eslint.config.mjs, vitest.config.ts, .gitignore, README.md, src/tools/pg.mjs, src/contracts/messages.ts, src/contracts/messages.test.ts
- [x] T2 — API core: settings, schema and first migration, error format, closed-by-default access check, Origin check, logs without bodies, test harness with fake SMS and clock · AC: 001-AC58 · files: src/api/main.ts, src/api/app.module.ts, src/api/config.ts, src/api/db/schema.ts, src/api/db/migrations/, src/api/access/, src/api/ports/, src/api/test/harness.ts, src/api/test/access.test.ts
- [x] T3 — Codes: send, check, 5 minutes, 5 tries, 60 seconds, 5 per 24 hours per purpose, refused SMS · AC: 001-AC6, 001-AC7, 001-AC9, 001-AC10, 001-AC11, 001-AC12, 001-AC13 · files: src/api/codes/, src/contracts/phone.ts, src/api/test/codes.test.ts
- [x] T4 — Registration start: confirm the phone, form ticket, pending and registered answers · AC: 001-AC8, 001-AC14, 001-AC15 · files: src/api/register/register.controller.ts, src/api/register/tickets.ts, src/api/test/register-start.test.ts
- [x] T5 — File store and content checks for documents and the photo · AC: 001-AC20, 001-AC21 · files: src/api/files/, src/api/test/files.test.ts
- [x] T6 — Registration forms: firm and shop, required fields, replacing a rejected request, no leftover files after a failure · AC: 001-AC16, 001-AC17, 001-AC18, 001-AC19, 001-AC23 · files: src/api/register/, src/contracts/register.ts, src/api/test/register-submit.test.ts
- [x] T7 — Firm and shop login, first password, 5 wrong tries, 30 days, logout · AC: 001-AC42, 001-AC43, 001-AC44, 001-AC45, 001-AC46, 001-AC47, 001-AC52, 001-AC54 · files: src/api/auth/, src/contracts/auth.ts, src/api/test/login.test.ts
- [x] T8 — Admin: developer-only command to create the account or change its password (typed, never an argument), login with password and code, 12 hours · AC: 001-AC24, 001-AC25, 001-AC53 · files: src/api/auth/admin-login.ts, src/tools/admin.ts, src/api/test/admin-login.test.ts
- [x] T9 — Admin list by status and request details · AC: 001-AC26, 001-AC27, 001-AC28, 001-AC29, 001-AC30 · files: src/api/admin/admin.controller.ts, src/contracts/admin.ts, src/api/test/admin-list.test.ts
- [x] T10 — Approve, reject, add a firm, message language, two decisions at once · AC: 001-AC4, 001-AC60, 001-AC31, 001-AC32, 001-AC33, 001-AC34, 001-AC35, 001-AC36, 001-AC37, 001-AC38, 001-AC62 · files: src/api/admin/decisions.ts, src/api/sms/texts.ts, src/api/test/decisions.test.ts
- [x] T11 — Refused SMS and sending again · AC: 001-AC39, 001-AC40, 001-AC41, 001-AC63, 001-AC64 · files: src/api/admin/resend.ts, src/api/test/resend.test.ts
- [x] T12 — Forgotten password, the same for every number · AC: 001-AC50, 001-AC51, 001-AC65 · files: src/api/auth/reset.ts, src/api/test/reset.test.ts
- [x] T13 — Own profile and file access · AC: 001-AC48, 001-AC49, 001-AC56, 001-AC57 · files: src/api/me/, src/api/files/files.controller.ts, src/api/test/profile.test.ts
- [x] T14 — Site shell: language detection and switch, API client, first page, Playwright setup · AC: 001-AC1, 001-AC2, 001-AC3, 001-AC55 · files: src/web/app/layout.tsx, src/web/app/page.tsx, src/web/i18n/, src/web/lib/api.ts, src/web/next.config.ts, playwright.config.ts, e2e/shell.spec.ts
- [x] T15 — Two design variants of the login screen and the admin request list, at 390 and 1440 px; STOP and let the owner choose; write the choice in the Log, keep it as the shared components and delete the other · AC: 001-AC26, 001-AC45 · files: src/web/app/variants/, src/web/ui/, src/web/app/globals.css
- [x] T16 — No-access page, file links, error page with «Аз нав», offline message, offline page · AC: 001-AC56, 001-AC57, 001-AC59, 001-AC66 · files: src/web/app/no-access/, src/web/app/files/[id]/route.ts, src/web/app/error.tsx, src/web/ui/offline.tsx, src/web/public/sw.js, src/web/public/offline.html, e2e/states.spec.ts
- [x] T17 — Category, number and code screens with the countdown · AC: 001-AC5, 001-AC6, 001-AC7, 001-AC8, 001-AC9, 001-AC10, 001-AC11, 001-AC12, 001-AC13, 001-AC14, 001-AC15 · files: src/web/app/register/, src/web/ui/code-form.tsx, e2e/register-code.spec.ts
- [x] T18 — Firm form and the shared form behaviour (empty fields, failure keeps data) · AC: 001-AC16, 001-AC18, 001-AC19, 001-AC23 · files: src/web/app/register/firm/, src/web/ui/form.tsx, e2e/register-firm.spec.ts
- [x] T19 — Shop form: files, photo, map, location; a 40 MB form goes through the site · AC: 001-AC17, 001-AC20, 001-AC21, 001-AC22, 001-AC61, 001-AC66 · files: src/web/app/register/shop/, src/web/ui/map.tsx, src/web/ui/file-field.tsx, e2e/register-shop.spec.ts
- [x] T20 — Login, admin code, first password and forgotten password screens; logout · AC: 001-AC24, 001-AC25, 001-AC42, 001-AC43, 001-AC44, 001-AC45, 001-AC46, 001-AC47, 001-AC50, 001-AC51, 001-AC52, 001-AC53, 001-AC54, 001-AC65 · files: src/web/app/login/, src/web/app/password/, src/web/app/forgot/, e2e/login.spec.ts
- [x] T21 — Firm and shop profile screens · AC: 001-AC48, 001-AC49 · files: src/web/app/profile/, e2e/profile.spec.ts
- [x] T22 — Admin list and request screens · AC: 001-AC26, 001-AC27, 001-AC28, 001-AC29, 001-AC30 · files: src/web/app/admin/requests/, e2e/admin-list.spec.ts
- [x] T23 — Admin actions: approve, reject, add a firm, send again · AC: 001-AC31, 001-AC32, 001-AC33, 001-AC34, 001-AC35, 001-AC36, 001-AC37, 001-AC38, 001-AC39, 001-AC40, 001-AC41, 001-AC62, 001-AC63, 001-AC64 · files: src/web/app/admin/requests/[id]/, src/web/app/admin/firms/new/, e2e/admin-actions.spec.ts
- [x] T24 — Must NOT sweep: no sideways scrolling on any screen at 390 and 1440 px, no password in logs or API answers, no admin sign-up or admin reset; one full walk from registration to profile for a firm and a shop · AC: 001-AC31, 001-AC45, 001-AC57, 001-AC58 · files: e2e/full-walk.spec.ts, e2e/widths.spec.ts, src/api/test/must-not.test.ts

## Coverage matrix
"api test" = Vitest against the real API and a real PostgreSQL. "e2e" = Playwright in the browser, with a screenshot.

| AC | Task | Proven by |
|---|---|---|
| 001-AC1 | T14 | e2e `[001-AC1] Russian browser gets Russian` |
| 001-AC2 | T14 | e2e `[001-AC2] other browser languages get Tajik` |
| 001-AC3 | T1, T14 | unit test `[001-AC3] every message exists in tg and ru`; e2e `[001-AC3] switch changes all texts and is remembered` |
| 001-AC4 | T10 | api test `[001-AC4] SMS uses the last language used` |
| 001-AC5 | T17 | e2e `[001-AC5] a category must be chosen first` |
| 001-AC6 | T3, T17 | api test `[001-AC6] a 6-digit code is sent`; e2e `[001-AC6]` |
| 001-AC7 | T3, T17 | api test `[001-AC7] a short number gets P02 and no SMS`; e2e `[001-AC7]` |
| 001-AC8 | T4, T17 | api test `[001-AC8] a right code within 5 minutes opens the form`; e2e `[001-AC8]` |
| 001-AC9 | T3, T17 | api test `[001-AC9] wrong and expired codes get P03`; e2e `[001-AC9]` |
| 001-AC10 | T3, T17 | api test `[001-AC10] the fifth wrong try cancels the code`; e2e `[001-AC10]` |
| 001-AC11 | T3, T17 | api test `[001-AC11] the sixth request in 24 hours is refused, per purpose`; e2e `[001-AC11]` |
| 001-AC12 | T3, T17 | api test `[001-AC12] no new code within 60 seconds, also for parallel requests`; e2e `[001-AC12] countdown` |
| 001-AC13 | T3, T17 | api test `[001-AC13] a refused SMS gets P06 and is not counted`; e2e `[001-AC13]` |
| 001-AC14 | T4, T17 | api test `[001-AC14] a pending number gets P07`; e2e `[001-AC14]` |
| 001-AC15 | T4, T17 | api test `[001-AC15] a registered number gets P08`; e2e `[001-AC15]` |
| 001-AC16 | T6, T18 | api test `[001-AC16] firm request is pending`; e2e `[001-AC16]` |
| 001-AC17 | T6, T19 | api test `[001-AC17] shop request is pending with all its data`; e2e `[001-AC17]` |
| 001-AC18 | T6, T18 | api test `[001-AC18] a new form replaces the rejected request`; e2e `[001-AC18]` |
| 001-AC19 | T6, T18 | api test `[001-AC19] an empty field creates nothing`; e2e `[001-AC19]` |
| 001-AC20 | T5, T19 | api test `[001-AC20] wrong type, over 10 MB, fourth file`; e2e `[001-AC20]` |
| 001-AC21 | T5, T19 | api test `[001-AC21] wrong photo type or size`; e2e `[001-AC21]` |
| 001-AC22 | T19 | e2e `[001-AC22] location refused shows Dushanbe` |
| 001-AC61 | T19 | e2e `[001-AC61] location allowed places a movable point` |
| 001-AC23 | T6, T18 | api test `[001-AC23] a failed save leaves no request and no files`; e2e `[001-AC23] data stays in the form` |
| 001-AC24 | T8, T20 | api test `[001-AC24] a right password alone does not sign the admin in`; e2e `[001-AC24]` |
| 001-AC25 | T8, T20 | api test `[001-AC25] the right code signs the admin in`; e2e `[001-AC25] opens the list` |
| 001-AC26 | T9, T15, T22 | api test `[001-AC26] pending list, oldest first`; e2e `[001-AC26]` |
| 001-AC27 | T9, T22 | api test `[001-AC27] approved and rejected lists`; e2e `[001-AC27]` |
| 001-AC28 | T9, T22 | api test `[001-AC28] an empty list is not an error`; e2e `[001-AC28] P14 is shown` |
| 001-AC29 | T9, T22 | api test `[001-AC29] shop details`; e2e `[001-AC29]` |
| 001-AC30 | T9, T22 | api test `[001-AC30] firm details`; e2e `[001-AC30]` |
| 001-AC31 | T10, T23, T24 | api test `[001-AC31] shop approved and password sent`; e2e `[001-AC31]` |
| 001-AC32 | T10, T23 | api test `[001-AC32] firm approved with its size`; e2e `[001-AC32]` |
| 001-AC33 | T10, T23 | api test `[001-AC33] no size, no action`; e2e `[001-AC33]` |
| 001-AC34 | T10, T23 | api test `[001-AC34] rejected with a reason and SMS`; e2e `[001-AC34]` |
| 001-AC35 | T10, T23 | api test `[001-AC35] an empty reason changes nothing`; e2e `[001-AC35]` |
| 001-AC36 | T10, T23 | api test `[001-AC36] a second decision, also at the same moment, gets P19 and sends no SMS`; e2e `[001-AC36]` |
| 001-AC37 | T10, T23 | api test `[001-AC37] admin adds a firm`; e2e `[001-AC37]` |
| 001-AC38 | T10, T23 | api test `[001-AC38] a taken number gets P20`; e2e `[001-AC38]` |
| 001-AC62 | T10, T23 | api test `[001-AC62] an added firm replaces the rejected request`; e2e `[001-AC62]` |
| 001-AC39 | T11, T23 | api test `[001-AC39] a refused SMS keeps the status`; e2e `[001-AC39] P21 is shown` |
| 001-AC63 | T11, T23 | api test `[001-AC63] when sending again is offered`; e2e `[001-AC63]` |
| 001-AC64 | T11, T23 | api test `[001-AC64] an own password is never replaced`; e2e `[001-AC64] no button` |
| 001-AC40 | T11, T23 | api test `[001-AC40] a new password works and the old one does not`; e2e `[001-AC40]` |
| 001-AC41 | T11, T23 | api test `[001-AC41] the same reason is sent again`; e2e `[001-AC41]` |
| 001-AC42 | T7, T20 | api test `[001-AC42] nothing else opens before the own password is set`; e2e `[001-AC42]` |
| 001-AC43 | T7, T20 | api test `[001-AC43] own password saved, SMS password dead`; e2e `[001-AC43]` |
| 001-AC44 | T7, T20 | api test `[001-AC44] short or different passwords`; e2e `[001-AC44]` |
| 001-AC45 | T7, T15, T20, T24 | api test `[001-AC45] login with the own password`; e2e `[001-AC45]` |
| 001-AC46 | T7, T20 | api test `[001-AC46] the same answer for wrong, unknown, pending and rejected`; e2e `[001-AC46]` |
| 001-AC47 | T7, T20 | api test `[001-AC47] fifth wrong password locks for 15 minutes, unknown numbers too`; e2e `[001-AC47]` |
| 001-AC48 | T13, T21 | api test `[001-AC48] shop profile`; e2e `[001-AC48]` |
| 001-AC49 | T13, T21 | api test `[001-AC49] firm profile`; e2e `[001-AC49]` |
| 001-AC50 | T12, T20 | api test `[001-AC50] the same answers and limits for every number, SMS only to approved firms and shops`; e2e `[001-AC50]` |
| 001-AC65 | T12, T20 | api test `[001-AC65] a refused SMS changes nothing in the answer`; e2e `[001-AC65]` |
| 001-AC51 | T12, T20 | api test `[001-AC51] password changed, other sessions ended, lock lifted`; e2e `[001-AC51]` |
| 001-AC52 | T7, T20 | api test `[001-AC52] session ends 30 days after login`; e2e `[001-AC52] an ended session opens the login screen` |
| 001-AC53 | T8, T20 | api test `[001-AC53] admin session ends after 12 hours`; e2e `[001-AC53]` |
| 001-AC54 | T7, T20 | api test `[001-AC54] logout ends only this session`; e2e `[001-AC54]` |
| 001-AC55 | T14 | e2e `[001-AC55] first page shows only the two actions` |
| 001-AC56 | T13, T16 | api test `[001-AC56] a visitor gets no data or file`; e2e `[001-AC56] P26 for a page and a file link` |
| 001-AC57 | T13, T16, T24 | api test `[001-AC57] no admin data and no one else's file`; e2e `[001-AC57]` |
| 001-AC58 | T2, T24 | api test `[001-AC58] every non-public route refuses a visitor and a wrong role` |
| 001-AC59 | T16 | e2e `[001-AC59] offline message, nothing sent, form kept` |
| 001-AC66 | T16, T19 | e2e `[001-AC66] failed page, action and map show P28 with retry` |
| 001-AC60 | T10 | api test `[001-AC60] no chosen language means Tajik` |

## Risks
- **No real SMS yet.** Everything works with the local outbox, but launch needs a provider contract and one more change (the `SmsSender` for that provider). Cyrillic SMS fit 70 characters per part, so П-15 and П-17 cost 2 or more parts each.
- **Someone can spend our SMS money** by asking codes for many different numbers; the spec limits only one number. A limit per device or address needs the owner's decision before launch, because many people share one address on mobile internet.
- **Someone can lock another person's login** for 15 minutes with 5 wrong passwords (follows from AC47). The way out is «Паролро фаромӯш кардам» (AC51).
- **Large shop forms on slow internet:** Next.js cuts forwarded requests after a default time limit. T19 raises it for development and proves a 40 MB form; in production the web server should send `/api` straight to the API.
- **OpenStreetMap's free tiles** have no guarantee and are for light use. The address is a setting; browser tests use a local fake tile.
- **New major versions** (NestJS 12, Vitest 5, Next.js 16) may clash with TypeScript 6 or with decorators. T1 and T2 show this before any feature code; versions are pinned.
- **Disk space:** drive C: has about 8 GB free. Packages, the test browser and builds may take 2–3 GB.
- **The workflow config is the owner's:** `commands` is empty, so until the owner pastes the block from T1 the workflow cannot run the checks by itself.
- **Hosting is not chosen.** Location in the browser and safe cookies need HTTPS, so the launch change must include it.

## Log
- 2026-12-29 — created.
- 2026-12-29 — the owner wants to see 2 design variants and choose before the screens are built (T15).
- 2026-12-29 — T15: the owner rejected both variants and a third (shop awning), gave a CRM picture as the reference and chose the blue look made from it («Ҳа, сайтро соз»). Boards of every screen: `design/`. Chosen with it: the number of requests on the three status cards; size, date and «Дубора фиристодан» in the lists.
- 2026-12-29 — T19: Next.js passed on only the first 10 MB of a form; the limit is raised to 45 MB. T24: browser tests run against the built site instead of `next dev`.
