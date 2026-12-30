---
status: draft
change: "009"
---

# 009 — Evidence

Санҷида шуд: 2026-12-30. Санҷишҳои браузер дар `e2e/logo.spec.ts`, Chrome, андозаҳои 390 ва 1440 px. Суратҳоро санҷиш ва ман аз сайти коркунанда гирифтем.

## Evidence
| AC | Status | Evidence |
|---|---|---|
| 009-AC1 | ✅ | test `[009-AC1]` (даромад, бақайдгирӣ, код, парол, «Иҷозат нест», «Хато шуд»; ду забон); `evidence/009-AC1.png` |
| 009-AC2 | ✅ | test `[009-AC2]`; `evidence/009-AC2.png` |
| 009-AC3 | ✅ | test `[009-AC3]`; `evidence/009-AC3.png` |
| 009-AC4 | ✅ | test `[009-AC4]` (саҳифаи профил; чорчӯбаи саҳифаҳои дорои меню умумист); `evidence/009-AC4.png` |
| 009-AC5 | ✅ | test `[009-AC5]` (рӯйхати дархостҳо); `evidence/009-AC5.png` |
| 009-AC6 | ✅ | test `[009-AC6]` (файлҳои додаи сайт бо расми ниҳоӣ баробаранд); расме ки сайт медиҳад: `evidence/009-AC6.png` |
| 009-AC7 | ✅ | test `[009-AC7]` (нишона, ном, `display: browser`); расме ки сайт медиҳад, бо гӯшаҳои квадратӣ ва гирд: `evidence/009-AC7.png`. Дар телефони ҳақиқӣ дида нашудааст |
| 009-AC8 | ✅ | test `[009-AC8]`; `evidence/009-AC8.png` |
| 009-AC9 | ✅ | tests `[009-AC9]` (саҳифаи кӯҳна иваз мешавад; номи кэш бо саҳифа мувофиқ аст) |
| 009-AC10 | ✅ | test `[009-AC10]`; `evidence/009-AC10.png` |

## Checks
- [x] typecheck (`npm run typecheck`)
- [x] lint (`npm run lint`)
- [x] tests (`npm test` 95/95; `npm run e2e` 110/110)
- [ ] review (gate 4)

`workflow.config.json` → `commands` холист, бинобар ин фармонҳои `package.json` иҷро шуданд.

## Not done
- nothing

## Unsure about
- Нишонаи экрани асосӣ ва варақаи браузер дар дастгоҳи ҳақиқӣ дида нашудаанд; барои телефон сайт бояд бо HTTPS бошад.
