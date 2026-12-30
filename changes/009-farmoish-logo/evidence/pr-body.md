# 009 — Логотипи Farmoish дар сайт

## Чӣ ва чаро
Сайт дар ҳама ҷо логотипи худи Farmoish-ро нишон медиҳад: болои саҳифаҳо, дар меню, дар варақаи браузер, дар экрани асосии телефон ва дар саҳифаи бе интернет. Талаботи нав R-067, [CR-001](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/tz/changes/CR-001.md), ТЗ 1.1. [Spec](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/spec.md), [нақша](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/plan.md).

## Чӣ хел
- Логотип дар саҳифаҳо як қисми умумист (`Logo`, `Mark`), расмаш дар дохили саҳифа аст.
- Нишонаи телефон сайтро дар браузер мекушояд, мисли пештара.
- Номи кэши саҳифаи бе интернет аз мундариҷаи он сохта мешавад, бинобар ин саҳифаи кӯҳна худаш иваз мешавад.
- ADR-и нав нест.

## Талабот ва далел
[evidence.md](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence.md). Санҷишҳо: 95/95 ва дар браузер 110/110; lint ва typecheck бе хато.

| AC | Чӣ | Ҳолат | Далел |
|---|---|---|---|
| 009-AC1 | Саҳифаҳои бе меню | ✅ | санҷиш `[009-AC1]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC1.png) |
| 009-AC2 | Саҳифаи аввал дар телефон | ✅ | санҷиш `[009-AC2]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC2.png) |
| 009-AC3 | Саҳифаи аввал дар компютер | ✅ | санҷиш `[009-AC3]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC3.png) |
| 009-AC4 | Дохили ҳисоб дар телефон | ✅ | санҷиш `[009-AC4]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC4.png) |
| 009-AC5 | Болои меню дар компютер | ✅ | санҷиш `[009-AC5]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC5.png) |
| 009-AC6 | Варақаи браузер | ✅ | санҷиш `[009-AC6]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC6.png) |
| 009-AC7 | Экрани асосии телефон | ✅ | санҷиш `[009-AC7]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC7.png) |
| 009-AC8 | «Интернет нест» | ✅ | санҷиш `[009-AC8]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC8.png) |
| 009-AC9 | Иваз шудани саҳифаи кӯҳна | ✅ | санҷиш `[009-AC9]` |
| 009-AC10 | «Хато шуд», вақте сайт ҷавоб намедиҳад | ✅ | санҷиш `[009-AC10]`, [сурат](https://github.com/ormonjonjamshedi-ops/Farmoish/blob/f979c21e7dfdae568e9288b9202082f1c3848e9b/changes/009-farmoish-logo/evidence/009-AC10.png) |

## Фарқ аз нақша ва иҷронашуда
- Санҷишҳои AC1 ва AC5 баъди commit-и сурх ислоҳ шуданд, сабаб дар evidence.md.
- Чор эроди ихтиёрии тафтишгарон дар evidence.md навишта шудаанд ва ислоҳ нашудаанд.

## Чӣ тавр бо даст санҷидан мумкин
1. `npm run dev`, баъд http://localhost:3000.
2. Саҳифаи аввалро дар андозаи телефон ва компютер бинед, баъд ворид шавед.
3. Серверро хомӯш кунед ва саҳифаро аз нав кушоед: «Хато шуд» бо логотип.

## Хавфҳо
- Нишона дар телефони ҳақиқӣ дида нашудааст: барои ин HTTPS лозим аст.
- Браузер метавонад нишонаи кӯҳнаи варақаро муддате нигоҳ дорад.

## Файлҳо
- Сайт: `src/web/app`, `src/web/ui`, `src/web/public`
- Санҷиш: `e2e/logo.spec.ts`, `e2e/helpers.ts`
- Расмҳо: `design/logo/final`
- Ҳуҷҷатҳо: `tz/` (дар он ду ҷавоби соҳиб дар бораи возврат ҳам ҳаст), `changes/009-farmoish-logo/`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
