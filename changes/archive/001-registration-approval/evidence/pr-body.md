# 001 — Бақайдгирӣ, иҷозати админ ва даромад

## Чӣ ва чаро
Фирма ва мағоза дархост мефиристанд, админ иҷозат медиҳад ё рад мекунад. Иҷозатгирифта бо рақами телефон ва парол медарояд. Нархи фирмаҳо танҳо ба мағозаҳои воқеӣ намоён мешавад. Талабот: [spec](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/spec.md), нақша: [plan](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/plan.md).

## Чӣ хел
- Сайт Next.js, сервер NestJS, база PostgreSQL. Қоидаҳоро сервер месанҷад, сайт танҳо нишон медиҳад.
- Қарорҳо: [ADR-0001](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/docs/adr/0001-next-nest-react-native.md), [ADR-0002](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/docs/adr/0002-one-repo-npm-workspaces-under-src.md), [ADR-0003](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/docs/adr/0003-postgresql-with-drizzle.md), [ADR-0004](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/docs/adr/0004-database-sessions-in-a-cookie.md).

## Талабот ва далел
Далели пурра: [evidence.md](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence.md).

| AC | Ҳолат | Далел |
|---|---|---|
| 001-AC1 | ✅ | санҷиш: сервер 0, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC1.png) |
| 001-AC2 | ✅ | санҷиш: сервер 0, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC2.png) |
| 001-AC3 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC3.png) |
| 001-AC4 | ✅ | санҷиш: сервер 3, браузер 1 |
| 001-AC5 | ✅ | санҷиш: сервер 0, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC5.png) |
| 001-AC6 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC6.png) |
| 001-AC7 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC7.png) |
| 001-AC8 | ✅ | санҷиш: сервер 3, браузер 4; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC8-shop.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC8.png) |
| 001-AC9 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC9.png) |
| 001-AC10 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC10.png) |
| 001-AC11 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC11.png) |
| 001-AC12 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC12.png) |
| 001-AC13 | ✅ | санҷиш: сервер 1, браузер 3; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC13.png) |
| 001-AC14 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC14.png) |
| 001-AC15 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC15.png) |
| 001-AC16 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC16.png) |
| 001-AC17 | ✅ | санҷиш: сервер 2, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC17-form.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC17.png) |
| 001-AC18 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC18.png) |
| 001-AC19 | ✅ | санҷиш: сервер 2, браузер 3; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC19-shop.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC19.png) |
| 001-AC20 | ✅ | санҷиш: сервер 4, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC20.png) |
| 001-AC21 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC21.png) |
| 001-AC22 | ✅ | санҷиш: сервер 0, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC22.png) |
| 001-AC23 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC23-shop.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC23.png) |
| 001-AC24 | ✅ | санҷиш: сервер 4, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC24.png) |
| 001-AC25 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC25.png) |
| 001-AC26 | ✅ | санҷиш: сервер 1, браузер 4; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC26-computer.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC26.png) |
| 001-AC27 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC27-computer.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC27-rejected-computer.png) |
| 001-AC28 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC28.png) |
| 001-AC29 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC29-computer.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC29.png) |
| 001-AC30 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC30-computer.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC30.png) |
| 001-AC31 | ✅ | санҷиш: сервер 3, браузер 3; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC31.png) |
| 001-AC32 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC32-form.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC32.png) |
| 001-AC33 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC33.png) |
| 001-AC34 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC34-form.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC34.png) |
| 001-AC35 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC35.png) |
| 001-AC36 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC36.png) |
| 001-AC37 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC37-form.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC37.png) |
| 001-AC38 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC38.png) |
| 001-AC39 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC39-computer.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC39.png) |
| 001-AC40 | ✅ | санҷиши браузер ва сервер; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC40.png) |
| 001-AC41 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC41.png) |
| 001-AC42 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC42.png) |
| 001-AC43 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC43-eye.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC43.png) |
| 001-AC44 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC44.png) |
| 001-AC45 | ✅ | санҷиш: сервер 3, браузер 10; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC45-eye.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC45-firm.png) |
| 001-AC46 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC46.png) |
| 001-AC47 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC47.png) |
| 001-AC48 | ✅ | санҷиш: сервер 2, браузер 3; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC48-computer.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC48.png) |
| 001-AC49 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC49.png) |
| 001-AC50 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC50.png) |
| 001-AC51 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC51.png) |
| 001-AC52 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC52.png) |
| 001-AC53 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC53.png) |
| 001-AC54 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC54.png) |
| 001-AC55 | ✅ | санҷиш: сервер 0, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC55.png) |
| 001-AC56 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC56.png) |
| 001-AC57 | ✅ | санҷиш: сервер 1, браузер 2; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC57.png) |
| 001-AC58 | ✅ | санҷиш: сервер 9, браузер 0 |
| 001-AC59 | ✅ | санҷиш: сервер 0, браузер 3; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC59-form.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC59-opened.png) |
| 001-AC60 | ✅ | санҷиш: сервер 1, браузер 0 |
| 001-AC61 | ✅ | санҷиш: сервер 0, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC61.png) |
| 001-AC62 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC62.png) |
| 001-AC63 | ✅ | санҷиш: сервер 2, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC63.png) |
| 001-AC64 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC64.png) |
| 001-AC65 | ✅ | санҷиш: сервер 1, браузер 1; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC65.png) |
| 001-AC66 | ✅ | санҷиш: сервер 0, браузер 6; [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC66-action.png), [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/work/2026-12-29-001-registration-approval/changes/archive/001-registration-approval/evidence/001-AC66-map.png) |

## Фарқ аз нақша
- T15: якчанд варианти дизайн шуд, соҳиби лоиҳа кабудро интихоб кард.
- T14, T24: санҷишҳои браузер якҷоя бо код ё баъди он навишта шуданд.
- T7, T9–T13, T20: баъзе санҷишҳо пеш аз код гузаштанд, чун қисми пештара онро иҷро мекард.
- [001-AC13]: санҷиши сервер иваз шуд. Пеш он ҷавоби «код рафт»-ро дар пахши дуюм қабул мекард.
- [001-AC24]: санҷиш иваз шуд, сервер акнун сонияҳои боқимондаро ҳам медиҳад.
- «Чашм» дар майдони парол баъдтар илова шуд. Соҳиби лоиҳа онро ҳамчун истисно аз Must NOT иҷозат дод (spec, Log).

## Дар тафтиш ислоҳ шуд
- Тақрибан 10 даромади якбора тамоми серверро овезон мекард.
- Забони дар саҳифаи даромад интихобшуда ба ҳисоб сабт намешуд.
- Баъди «SMS нарафт» пахши дуюм саҳифаи кодро мекушод, гарчанде SMS нарафта буд.
- Забон ҳангоми иваз кардани парол ҳам сабт намешуд.
- Агар коди нав нарафта бошад, тугма сонияҳоро нишон намедод.
- Андозаи фирма («Хурд» ё «Калон»), ки пеш аз пурра бор шудани саҳифа интихоб шуда буд, гум мешуд.
- Сервер пайвасти бекорро баъди 5 сония мебаст, ва гоҳе даромад бо пароли дуруст «Хато шуд» медод.

## Иҷро нашуд
- Чизе аз вазифаҳои нақша намондааст.

## Хатарҳо ва чизҳои номаълум
- Санҷиши браузерии [001-AC40] 2026-12-29 як бор афтид. Сабаби эҳтимолӣ ёфт ва ислоҳ шуд (пайвасти баъди 5 сония басташуда), вале барои ҳамон як афтидан исбот нест, чунки сабти он нигоҳ дошта нашуда буд.
- [001-AC12]: 60 сония барои ҳар мақсад алоҳида ҳисоб мешавад (бақайдгирӣ, иваз кардани парол).
- SMS-и воқеӣ ҳанӯз пайваст нест. Пеш аз кушодани сайт HTTPS ва маҳдудияти хароҷоти SMS лозим аст.

## Чӣ тавр бо даст санҷидан
1. `npm install`, баъд `npm run admin -- 900000001` ва `npm run dev`.
2. Дар http://localhost:3000 мағоза ё фирма бақайд кунед. Кодҳо дар `.local/sms-outbox.log` меоянд.
3. Ҳамчун админ дароед, иҷозат диҳед, баъд бо пароли SMS ҳамчун мағоза дароед.

## Файлҳо
- `src/api` сервер, `src/web` сайт, `src/contracts` қоидаҳои умумӣ, `src/tools` ёрирасонҳо
- `e2e` санҷишҳои браузер
- `changes`, `docs`, `tz`, `design` ҳуҷҷатҳо ва дизайн
- `.claude/skills` ёрирасонҳои Claude, ба сайт дахл надоранд

🤖 Generated with [Claude Code](https://claude.com/claude-code)
