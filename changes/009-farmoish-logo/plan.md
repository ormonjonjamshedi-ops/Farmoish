---
status: approved
change: "009"
spec: changes/009-farmoish-logo/spec.md
created: 2026-12-30
---

# 009 — Plan

## Approach
The drawing is finished (`design/logo/final`) and most of the site already shows it in uncommitted files: `Logo` and `Mark` in `src/web/ui/parts.tsx`, the computer menu, `favicon.ico` and `icon.svg`. This plan puts that work under tests and adds the three missing places: the first page on a phone, the phone's home screen and the page stored for use without internet. Nothing changes in the API, the database or the behaviour of the site. Every test compares what the site shows with the files in `design/logo/final`, so the site and the drawing cannot drift apart.

## Decisions
- **D1 — The logo in the pages is one React component with an inline drawing** (`Logo`, `Mark`), not an image file → no extra request, no flash while loading, colour comes from the existing `--main`. The word stays text in the site's own font.
- **D2 — First page on a phone:** the word in the heading becomes `Logo`; the logo in the header stays hidden there, as today → the logo is seen once (AC2) and the approved layout does not move. `Logo` is built from `span`s, so it may stand inside a heading.
- **D3 — Browser tab:** the files `favicon.ico` and `icon.svg` in `src/web/app`, which Next.js links by itself. They are the simplified small drawing (`favicon.svg`: thicker F, two teeth), because the full drawing is not readable at 16 px.
- **D4 — Home screen:** one picture, `src/web/app/apple-icon.png` (a copy of `app-icon.png`, 512 px), serves iPhone through Next.js and Android through `src/web/app/manifest.webmanifest`. The manifest says `display: browser`, so the icon opens the site in the browser as before (Must NOT). The white mark lies inside the safe circle, so the picture is also given as `maskable`: Android may cut it round without cutting the mark.
- **D5 — Stored page without internet:** `offline.html` gets the whole logo inline (`horizontal-color.svg`, letters as shapes), because no font or file can be loaded there.
- **D6 — Replacing the old stored page:** the browser fetches the page again only when `sw.js` itself changes. The cache name therefore carries the first 8 characters of the page's SHA-256, and a test compares them → whoever changes the page later cannot forget this (AC9). Line endings are normalised before hashing.
- **D7 — Repository:** only `design/logo/final` is committed. The unchosen variants and the outdated brief stay on the owner's computer, uncommitted (Must NOT).
- **D8 — Screenshots:** `shot()` writes to the evidence folder of the change in its name while that folder is in `changes/`, otherwise to `test-results/evidence` → archived evidence is never overwritten and no later change has to touch this again.

No new ADR: nothing here is hard to reverse.

## Contracts
- `Mark(): <svg class="mark" aria-hidden>` · `Logo(): <span class="logo">` with the mark and the word «Farmoish».
- `/manifest.webmanifest`: `name` and `short_name` "Farmoish", `start_url` "/", `display` "browser", one 512×512 PNG icon with the purposes `any` and `maskable`.
- `sw.js`: `CACHE = 'offline-<first 8 characters of the SHA-256 of offline.html>'`.

## Files
- Create: `e2e/logo.spec.ts`, `src/web/app/apple-icon.png`, `src/web/app/manifest.webmanifest`, `design/logo/final/*`, `src/web/app/favicon.ico`, `src/web/app/icon.svg`.
- Modify: `src/web/ui/parts.tsx`, `src/web/ui/app-shell.tsx`, `src/web/app/globals.css`, `src/web/app/page.tsx`, `src/web/public/offline.html`, `src/web/public/sw.js`, `e2e/helpers.ts`.

## Tasks
<!-- Format: - [ ] Tn — <text> · AC: NNN-AC1, NNN-AC2 · files: path/a, path/b   ([x] after its commit) -->
- [x] T1 — The logo above the pages, in the computer menu and in the browser tab: tests against the final drawing (seen red on a clean copy without the logo files), then the finished files are committed · AC: 009-AC1, 009-AC3, 009-AC4, 009-AC5, 009-AC6 · files: e2e/logo.spec.ts, e2e/helpers.ts, src/web/ui/parts.tsx, src/web/ui/app-shell.tsx, src/web/app/globals.css, src/web/app/favicon.ico, src/web/app/icon.svg, design/logo/final
- [ ] T2 — The first page on a phone shows the logo once, above the two buttons · AC: 009-AC2 · files: e2e/logo.spec.ts, src/web/app/page.tsx, src/web/ui/parts.tsx, src/web/app/globals.css
- [ ] T3 — The icon and the name for the phone's home screen · AC: 009-AC7 · files: e2e/logo.spec.ts, src/web/app/apple-icon.png, src/web/app/manifest.webmanifest
- [ ] T4 — The logo on the stored page, for «Интернет нест» and «Хато шуд», and the old stored page is replaced · AC: 009-AC8, 009-AC9, 009-AC10 · files: e2e/logo.spec.ts, src/web/public/offline.html, src/web/public/sw.js

## Coverage matrix
| AC | Task | Proven by |
|---|---|---|
| 009-AC1 | T1 | test `[009-AC1] logo above every page without a menu` (login, registration, code, password, P26, P28; 390 and 1440 px), screenshots |
| 009-AC2 | T2 | test `[009-AC2] first page on a phone shows the logo once above the buttons`, screenshot |
| 009-AC3 | T1 | test `[009-AC3] first page on a computer shows the logo`, screenshot |
| 009-AC4 | T1 | test `[009-AC4] logo above the pages of an account on a phone`, screenshot |
| 009-AC5 | T1 | test `[009-AC5] mark above the menu on a computer`, screenshot |
| 009-AC6 | T1 | test `[009-AC6] browser tab icon is the final drawing` (the linked files are fetched and compared) |
| 009-AC7 | T3 | test `[009-AC7] phones get the icon and the name` (links, manifest and picture are fetched and compared; `display: browser`) |
| 009-AC8 | T4 | test `[009-AC8] logo on the page opened without internet`, screenshot |
| 009-AC9 | T4 | tests `[009-AC9] an old stored page is replaced on the next visit` (a small server gives the old version first, then the real files) and `[009-AC9] the cache name follows the page` |
| 009-AC10 | T4 | test `[009-AC10] logo on the stored page when the site does not answer` (the small server is switched off), screenshot |

Must NOT: the logo looks the same after the language is switched, and the old shop icon is not in it (checked in the AC1 test); no sideways scrolling at 390 and 1440 px (the existing `widths.spec.ts` runs over the same pages). All 99 browser tests of 001 must stay green.

## Risks
- Real phones: the tests prove what the site gives to a phone. Seeing the icon on a real home screen needs the site on HTTPS, so it is checked by hand after the hosting is ready. Newer iPhones also let the person choose to open any site as an app; a site cannot forbid that.
- Browsers keep tab icons for a long time, so on a computer that has already opened the site the old icon may stay until the cache is cleared.
- The logo files were made in another chat that uses the same folder; until this change is merged only one chat may change the branch.

## Log
- 2026-12-30 — created.
