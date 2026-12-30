---
status: done
change: "001"
---

# 001 — Evidence

Checks of 2026-12-30, run from the package.json scripts (workflow.config.json has no commands): lint and typecheck clean, 95 server tests passed; browser tests, on a clean copy of the committed code, 99 of 99 in one normal run (4 at a time) and in five runs under double load (8 at a time).

## Evidence
<!-- Status cell starts with ✅ (proven), ⚠️ (done, not verified) or ❌ (not done). -->
| AC | Status | Evidence |
|---|---|---|
| 001-AC1 | ✅ | test `[001-AC1] Russian browser gets Russian`; 0 server, 1 browser tests; evidence/001-AC1.png |
| 001-AC2 | ✅ | test `[001-AC2] other browser languages get Tajik`; 0 server, 1 browser tests; evidence/001-AC2.png |
| 001-AC3 | ✅ | test `[001-AC3] switch changes all texts and is remembered`; 2 server, 1 browser tests; evidence/001-AC3.png |
| 001-AC4 | ✅ | test `[001-AC4] a language chosen on the login screen is kept with the account`; 3 server, 1 browser tests |
| 001-AC5 | ✅ | test `[001-AC5] a category must be chosen first`; 0 server, 1 browser tests; evidence/001-AC5.png |
| 001-AC6 | ✅ | test `[001-AC6] a code is sent to the number, also written with spaces and the prefix`; 2 server, 1 browser tests; evidence/001-AC6.png |
| 001-AC7 | ✅ | test `[001-AC19] a new firm needs a name, [001-AC7] and a full number`; 1 server, 2 browser tests; evidence/001-AC7.png |
| 001-AC8 | ✅ | test `[001-AC8] the right code opens the form: Фирма`; 3 server, 4 browser tests; evidence/001-AC8-shop.png, evidence/001-AC8.png |
| 001-AC9 | ✅ | test `[001-AC9] wrong and expired codes get P03`; 2 server, 1 browser tests; evidence/001-AC9.png |
| 001-AC10 | ✅ | test `[001-AC10] the fifth wrong try gets P04 and the code is dead`; 2 server, 1 browser tests; evidence/001-AC10.png |
| 001-AC11 | ✅ | test `[001-AC11] five admin codes in 24 hours are the limit`; 1 server, 2 browser tests; evidence/001-AC11.png |
| 001-AC12 | ✅ | test `[001-AC12] the button counts the seconds down and then sends a new code`; 1 server, 2 browser tests; evidence/001-AC12.png |
| 001-AC13 | ✅ | test `[001-AC13] a refused SMS shows P06 at the admin login`; 1 server, 3 browser tests; evidence/001-AC13.png |
| 001-AC14 | ✅ | test `[001-AC14] a pending number gets P07 and no form`; 1 server, 1 browser tests; evidence/001-AC14.png |
| 001-AC15 | ✅ | test `[001-AC15] a approved number gets P08 and no form`; 1 server, 1 browser tests; evidence/001-AC15.png |
| 001-AC16 | ✅ | test `[001-AC16] firm request is pending`; 1 server, 1 browser tests; evidence/001-AC16.png |
| 001-AC17 | ✅ | test `[001-AC17] shop request is pending with all its data`; 2 server, 2 browser tests; evidence/001-AC17-form.png, evidence/001-AC17.png |
| 001-AC18 | ✅ | test `[001-AC18] a new form replaces the rejected request, also with another category`; 1 server, 1 browser tests; evidence/001-AC18.png |
| 001-AC19 | ✅ | test `[001-AC19] a new firm needs a name, [001-AC7] and a full number`; 2 server, 3 browser tests; evidence/001-AC19-shop.png, evidence/001-AC19.png |
| 001-AC20 | ✅ | test `[001-AC20] wrong type, over 10 MB and a fourth file get P11`; 4 server, 2 browser tests; evidence/001-AC20.png |
| 001-AC21 | ✅ | test `[001-AC21] wrong photo type or size gets P12`; 2 server, 1 browser tests; evidence/001-AC21.png |
| 001-AC22 | ✅ | test `[001-AC22] location refused shows Dushanbe`; 0 server, 1 browser tests; evidence/001-AC22.png |
| 001-AC23 | ✅ | test `[001-AC23] data stays in the form`; 1 server, 2 browser tests; evidence/001-AC23-shop.png, evidence/001-AC23.png |
| 001-AC24 | ✅ | test `[001-AC24] a right password alone does not sign the admin in`; 4 server, 1 browser tests; evidence/001-AC24.png |
| 001-AC25 | ✅ | test `[001-AC25] the right code opens the list`; 2 server, 1 browser tests; evidence/001-AC25.png |
| 001-AC26 | ✅ | test `[001-AC26] waiting requests with category, name, number and date, oldest first`; 1 server, 4 browser tests; evidence/001-AC26-computer.png, evidence/001-AC26.png |
| 001-AC27 | ✅ | test `[001-AC27] approved and rejected lists, the rejected with the reason`; 2 server, 1 browser tests; evidence/001-AC27-computer.png, evidence/001-AC27-rejected-computer.png, evidence/001-AC27-rejected.png, evidence/001-AC27.png |
| 001-AC28 | ✅ | test `[001-AC28] P14 is shown for each empty list`; 1 server, 1 browser tests; evidence/001-AC28.png |
| 001-AC29 | ✅ | test `[001-AC29] shop request with all its data`; 1 server, 1 browser tests; evidence/001-AC29-computer.png, evidence/001-AC29.png |
| 001-AC30 | ✅ | test `[001-AC30] firm request with the choice of size`; 2 server, 1 browser tests; evidence/001-AC30-computer.png, evidence/001-AC30.png |
| 001-AC31 | ✅ | test `[001-AC31] shop approved and password sent, which the admin never sees`; 3 server, 3 browser tests; evidence/001-AC31.png |
| 001-AC32 | ✅ | test `[001-AC32] firm approved with its size`, `[001-AC32] a size chosen before the page is ready is not lost`; 1 server, 2 browser tests; evidence/001-AC32-form.png, evidence/001-AC32.png |
| 001-AC33 | ✅ | test `[001-AC33] no size, no action, for a request and for a new firm`; 1 server, 1 browser tests; evidence/001-AC33.png |
| 001-AC34 | ✅ | test `[001-AC34] rejected with a reason and SMS`; 1 server, 1 browser tests; evidence/001-AC34-form.png, evidence/001-AC34.png |
| 001-AC35 | ✅ | test `[001-AC35] an empty reason gets P18 and changes nothing; the rejection can be taken back`; 1 server, 1 browser tests; evidence/001-AC35.png |
| 001-AC36 | ✅ | test `[001-AC36] an answered request gets P19, keeps its status and sends no SMS`; 1 server, 1 browser tests; evidence/001-AC36.png |
| 001-AC37 | ✅ | test `[001-AC37] admin adds a firm`; 2 server, 1 browser tests; evidence/001-AC37-form.png, evidence/001-AC37.png |
| 001-AC38 | ✅ | test `[001-AC38] a taken number gets P20`; 1 server, 1 browser tests; evidence/001-AC38.png |
| 001-AC39 | ✅ | test `[001-AC39] a refused SMS keeps the status and P21 is shown`; 2 server, 1 browser tests; evidence/001-AC39-computer.png, evidence/001-AC39.png |
| 001-AC40 | ✅ | tests `[001-AC40] a new password works and the old one does not`, `[001-AC40] [001-AC45] a login on a connection unused for some seconds is answered`; passed in all six full runs of 2026-12-30, five of them under double load; evidence/001-AC40.png |
| 001-AC41 | ✅ | test `[001-AC41] the same reason is sent again`; 1 server, 1 browser tests; evidence/001-AC41.png |
| 001-AC42 | ✅ | test `[001-AC42] the own password comes before every other page`; 1 server, 1 browser tests; evidence/001-AC42.png |
| 001-AC43 | ✅ | test `[001-AC43] own password opens the profile and the SMS password is dead`; 1 server, 2 browser tests; evidence/001-AC43-eye.png, evidence/001-AC43.png |
| 001-AC44 | ✅ | test `[001-AC44] short or different passwords get P22 and change nothing`; 1 server, 1 browser tests; evidence/001-AC44.png |
| 001-AC45 | ✅ | test `[001-AC31] [001-AC45] from the registration to the profile: Фирма`; 3 server, 10 browser tests; evidence/001-AC45-eye.png, evidence/001-AC45-firm.png, evidence/001-AC45-walk-firm.png, evidence/001-AC45-walk-shop.png, evidence/001-AC45.png |
| 001-AC46 | ✅ | test `[001-AC46] the same answer for wrong, unknown, pending and rejected`; 1 server, 1 browser tests; evidence/001-AC46.png |
| 001-AC47 | ✅ | test `[001-AC47] the fifth wrong password locks the number, also for the right password`; 2 server, 1 browser tests; evidence/001-AC47.png |
| 001-AC48 | ✅ | test `[001-AC48] shop profile`; 2 server, 3 browser tests; evidence/001-AC48-computer.png, evidence/001-AC48.png |
| 001-AC49 | ✅ | test `[001-AC49] firm profile`; 1 server, 1 browser tests; evidence/001-AC49.png |
| 001-AC50 | ✅ | test `[001-AC50] every number gets the same screen, only an approved account gets the SMS`; 2 server, 1 browser tests; evidence/001-AC50.png |
| 001-AC51 | ✅ | test `[001-AC51] a new password opens the profile, lifts the lock and ends other sessions`; 2 server, 1 browser tests; evidence/001-AC51.png |
| 001-AC52 | ✅ | test `[001-AC52] an ended session opens the login screen`; 1 server, 1 browser tests; evidence/001-AC52.png |
| 001-AC53 | ✅ | test `[001-AC53] a session that ends while a request is open leads to the login screen`; 1 server, 2 browser tests; evidence/001-AC53.png |
| 001-AC54 | ✅ | test `[001-AC54] logout ends this device only and opens the login screen`; 1 server, 1 browser tests; evidence/001-AC54.png |
| 001-AC55 | ✅ | test `[001-AC55] first page shows only the two actions`; 0 server, 1 browser tests; evidence/001-AC55.png |
| 001-AC56 | ✅ | test `[001-AC56] P26 for a page and a file link`; 1 server, 1 browser tests; evidence/001-AC56.png |
| 001-AC57 | ✅ | test `[001-AC57] a firm sees no admin page and no file of a shop`; 1 server, 2 browser tests; evidence/001-AC57.png |
| 001-AC58 | ✅ | test `[001-AC58] a route without a mark refuses a visitor`; 9 server, 0 browser tests |
| 001-AC59 | ✅ | test `[001-AC59] without internet nothing is sent and the form is kept`; 0 server, 3 browser tests; evidence/001-AC59-form.png, evidence/001-AC59-opened.png, evidence/001-AC59.png |
| 001-AC60 | ✅ | test `[001-AC60] no chosen language means Tajik`; 1 server, 0 browser tests |
| 001-AC61 | ✅ | test `[001-AC61] a point is placed there and can be moved`; 0 server, 1 browser tests; evidence/001-AC61.png |
| 001-AC62 | ✅ | test `[001-AC62] an added firm replaces the rejected request`; 1 server, 1 browser tests; evidence/001-AC62.png |
| 001-AC63 | ✅ | test `[001-AC63] sending again is offered for a rejection and until the own password is set`; 2 server, 1 browser tests; evidence/001-AC63.png |
| 001-AC64 | ✅ | test `[001-AC64] no button after the own password, and a page left open cannot replace it`; 1 server, 1 browser tests; evidence/001-AC64.png |
| 001-AC65 | ✅ | test `[001-AC65] a refused SMS changes nothing on the screen`; 1 server, 1 browser tests; evidence/001-AC65.png |
| 001-AC66 | ✅ | test `[001-AC66] a failed answer shows P28 with «Аз нав» and changes nothing`; 0 server, 6 browser tests; evidence/001-AC66-action.png, evidence/001-AC66-map.png, evidence/001-AC66-page.png, evidence/001-AC66.png |

## Checks
- [x] typecheck
- [x] lint
- [x] tests
- [x] review (gate 4): four lenses read the change. Fixed: parallel logins blocked the site (AC45), login did not keep the language (AC4), a second press after a refused SMS opened the code screen (AC13). A second reading found two more, also fixed: the language after a password reset (AC4), the countdown after a refused new code (AC12). No blocking finding is open: the owner allowed the eye as an exception to Must NOT (spec.md, Log)

## Not done
- nothing

## Unsure about
- [001-AC40] failed once on 2026-12-29 (stayed on /login) and no trace was kept. On 2026-12-30 a login in another test failed with a trace: the site's proxy got a 500 because the API had closed a kept connection after its default 5 seconds. This was a real fault of the site, reproduced by a test and fixed (75 seconds). It is the likely cause of the first failure too, but that is not proven.
- Under double load some pages came after 6 s while the tests waited 5 s; the wait is now 15 s (no AC sets a time).
- Found on the way and fixed: a size chosen before the page's scripts were ready was lost [001-AC32]; tests pressed the map before it was loaded.
- [001-AC12] says 60 seconds per number; the code and the approved plan (D5) count per number and purpose, so registration and forgotten password can each send one SMS within a minute.
- The 40 MB shop form failed in some runs because the test pressed the map before it was loaded; that probably explains the one hang on 2026-12-29 too, but no trace of it exists.
- Browser location and safe cookies were tried on localhost only; HTTPS comes with the hosting.
- The automatic tests use local map pictures; the real OpenStreetMap service was opened by hand once and worked.
