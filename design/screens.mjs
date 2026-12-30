// Every screen and state of feature 001, for the phone (m) and the computer. Names and numbers are made up.
import { P, icon, waves, ribbons, map, photo } from './kit.mjs';
const logo = `<div class="logo"><span class="mark">${icon('shop', 20)}</span><span>Farmoish</span></div>`;
const lang = '<div class="lang"><span class="on">Тоҷикӣ</span><span>Русский</span></div>';
const btn = (t, c = 'pri', i = '') => `<div class="btn ${c}">${i && icon(i, 20)}<span>${t}</span></div>`;
const err = (n) => `<div class="err">${icon('warn', 18)}<span>${P[n]}</span></div>`;
const note = (n, c = 'nb', i = 'warn') => `<div class="note ${c}">${icon(i, 20)}<span>${P[n]}</span></div>`;
const field = (l, v, { bad, foc, ph, pre } = {}) => `<div><div class="lab">${l}</div><div class="in ${bad ? 'bad' : foc ? 'foc' : ''}">${pre ? `<span class="mute">${pre}</span>` : ''}<span class="grow ${ph ? 'mute' : ''}">${v || '&nbsp;'}</span></div>${bad ? err(bad) : ''}</div>`;
const phone = (v = '90 011 22 33', o = {}) => field('Рақами телефон', v, { pre: '+992', ...o });
const dots = '••••••••';
const tag = (firm) => `<span class="tag ${firm ? 'tf' : 'ts'}">${icon(firm ? 'firm' : 'shop', 16)}<span>${firm ? 'Фирма' : 'Мағоза'}</span></span>`;
const head = (t, s = '') => `<div class="col" style="gap:8px"><h1>${t}</h1>${s ? `<div class="mute">${s}</div>` : ''}</div>`;

const intro = '<div class="big">Молро аз фирма бе занг фармоиш диҳед.</div>';
const names = ['Категория', 'Рақами телефон', 'Коди SMS', 'Маълумот'];
const steps = (n) => `<div class="big">Бақайдгирӣ</div><div class="steps">${names.map((t, k) => `<div class="step ${k > n ? 'no' : ''}"><span class="dot">${k < n ? icon('check', 20) : k + 1}</span><span>${t}</span></div>`).join('')}</div>`;
// The sheet for everything outside an account. n = step of the registration.
const auth = (body, { n, wide, hero } = {}) => (m) => `${m && hero ? ribbons('bg', 390, 844) : waves('bg')}<div class="au">${m ? '' : `<div class="side">${ribbons('bg', 640, 820)}<div class="txt">${n === undefined ? intro : steps(n)}</div></div>`}
<div class="main"><div class="row sp top">${m && hero ? `<span></span>${lang}` : `${logo}${lang}`}</div>${m && hero ? `<div class="hero">${intro}</div>` : ''}<div class="${wide ? 'mid wide' : 'mid'}">${n === undefined ? '' : m ? `<div class="bar">${names.map((_, k) => `<b class="${k <= n ? 'on' : ''}"></b>`).join('')}</div>` : ''}<div class="col" style="gap:20px">${typeof body === 'function' ? body(m) : body}</div></div></div></div>`;

const nav = (items, m) => `<div class="nav">${m ? '' : `<span class="mark">${icon('shop', 24)}</span>`}${items.map(([i, t, on]) => `<div class="nv ${on ? 'on' : ''}"><span class="b">${icon(i)}</span><span>${t}</span></div>`).join('')}</div>`;
const app = (items, title, body, right = '', back = false) => (m) => `${m ? '' : waves('bg')}<div class="app">${m ? `<div class="row sp hd">${logo}${lang}</div>` : nav(items)}<div class="body"><div class="row sp"><div class="row">${back ? `<span data-go="Интизори иҷозат">${icon('back', 26)}</span>` : ''}<h1>${title}</h1></div>${m ? '' : `<div class="row">${right}${lang}</div>`}</div>${typeof body === 'function' ? body(m) : body}</div>${m ? nav(items, 1) : ''}</div>`;
const adm = (on) => [['list', 'Дархостҳо', on === 0], ['plus', 'Фирмаи нав', on === 1], ['out', 'Баромадан']];
const me = [['user', 'Профил', true], ['out', 'Баромадан']];

const stat = (on, n = [4, 57, 3]) => `<div class="st">${['Интизори иҷозат', 'Иҷозатдор', 'Радшуда'].map((t, k) => `<div class="s ${k === on ? 'on' : ''}" data-go="${t}"><div class="h h${k + 1}c">${t}</div><div class="n"><span>${n[k]}</span>${icon(['clock', 'check', 'close'][k], 24)}</div></div>`).join('')}</div>`;
// Only the waiting requests open; their rows have five cells.
const go2 = (r) => r.length === 5 ? ` data-go="${r[0].includes('Фирма') ? 'Дархости фирма' : 'Дархости мағоза'}"` : '';
const table = (cols, tpl, rows) => (m) => m
  ? `<div class="col" style="gap:10px">${rows.map((r) => `<div class="card col" style="gap:10px"${go2(r)}><div class="row sp">${r[0]}<span class="mute">${r[3]}</span></div><div class="nm">${r[1]}</div><div class="mute">${r[2]}</div>${r.slice(4).filter((x) => x && !x.includes('class="i"') || x?.includes('btn') || x?.includes('tr"')).join('')}</div>`).join('')}</div>`
  : `<div class="tb"><div class="tr0" style="grid-template-columns:${tpl}">${cols.map((c) => `<span>${c}</span>`).join('')}</div>${rows.map((r) => `<div class="tr1" style="grid-template-columns:${tpl}"${go2(r)}>${r.map((c) => `<div>${c}</div>`).join('')}</div>`).join('')}</div>`;
const go = icon('next', 20);
const again = btn('Дубора фиристодан', 'out sm');
const alone = `<div class="row" style="justify-content:flex-end">${again}</div>`;
const noSms = `<span class="tag tr">${icon('warn', 16)}<span>${P[21]}</span></span>`;
const wait = [[tag(0), '<span class="nm">Мағозаи «Баракат»</span>', '+992 90 011 22 33', '27 декабр, 09:14', go], [tag(1), '<span class="nm">Шириниҳои Ҳисор</span>', '+992 91 845 10 07', '27 декабр, 16:40', go], [tag(0), '<span class="nm">Мини-маркети Ҷӯра</span>', '+992 98 730 55 12', '28 декабр, 11:05', go], [tag(0), '<span class="nm">Хӯроквории Қурғонтеппа, кӯчаи Айнӣ</span>', '+992 55 220 18 46', '29 декабр, 08:32', go]];
const okd = [[tag(1), '<span class="nm">Орди Суғд</span>', '+992 92 700 14 25', '26 декабр, 10:20', 'Калон', `<div class="row sp">${noSms}${again}</div>`], [tag(0), '<span class="nm">Мағозаи «Сомон»</span>', '+992 93 415 60 08', '25 декабр, 15:02', '', alone], [tag(1), '<span class="nm">Нӯшокиҳои Варзоб</span>', '+992 90 555 31 70', '24 декабр, 12:47', 'Хурд', ''], [tag(0), '<span class="nm">Дӯкони Меҳргон</span>', '+992 98 101 22 90', '24 декабр, 09:30', '', '']];
const no = [[tag(0), '<span class="nm">Мағозаи «Наврӯз»</span>', '+992 91 333 40 12', '26 декабр, 17:11', '<span>Сурати патент хонда намешавад</span>', alone], [tag(1), '<span class="nm">Молҳои Роҳат</span>', '+992 55 808 17 63', '25 декабр, 11:36', '<span>Номи фирма пурра нест</span>', alone], [tag(0), '<span class="nm">Дӯкони Сино</span>', '+992 93 220 77 41', '23 декабр, 14:08', '<span>Нуқта дар харита нодуруст аст</span>', `<div class="row sp">${noSms}${again}</div>`]];
const list = (on, cols, tpl, rows, n) => app(adm(0), 'Дархостҳо', (m) => `${stat(on, n)}${rows ? table(cols, tpl, rows)(m) : `<div class="card col" style="justify-items:center;padding:64px 20px"><span class="ic ik">${icon('list')}</span><div class="mute">${P[14]}</div></div>`}`, btn('Илова кардани фирма', 'blk', 'plus'));

const kv = (l, v) => `<div class="kv"><span>${l}</span><b>${v}</b></div>`;
const docs = ['patent-1.jpg', 'patent-2.jpg', 'andoz.pdf'].map((f, k) => `<div class="fl"><span class="ic ${k === 2 ? 'ir' : 'is'}">${icon(k === 2 ? 'file' : 'image')}</span><div class="grow"><div class="nm">${f}</div><div class="mute" style="font-size:14px">${['2,4 МБ', '3,1 МБ', '640 КБ'][k]}</div></div>${icon('next', 20)}</div>`);
const shopCards = (m) => { const w = m ? 322 : 724; return `<div class="card col">${tag(0)}${kv('Ном', 'Мағозаи «Баракат»')}${kv('Рақами телефон', '+992 90 011 22 33')}</div><div class="card col"><h2>Ҳуҷҷатҳо</h2>${docs.join('')}</div><div class="card col"><h2>Ҷойгиршавӣ</h2>${map(w, m ? 200 : 260)}${kv('Суроға', 'Душанбе, кӯчаи Рӯдакӣ 84')}</div>`; };
const photoCard = (m) => `<div class="card col"><h2>Сурати мағоза</h2>${photo(m ? 322 : 356, m ? 193 : 214)}</div>`;
const act = (inner) => `<div class="card col"><h2>Ҷавоб ба дархост</h2>${inner}</div>`;
const yesno = `${btn('Иҷозат додан', 'pri', 'check')}${btn('Рад кардан', 'red', 'close')}`;
const reason = (v, bad) => `<div><div class="lab">Сабаби рад</div><div class="in area ${bad ? 'bad' : 'foc'}"><span>${v || '&nbsp;'}</span></div>${bad ? err(18) : ''}</div>${btn('Рад кардан ва фиристодани SMS', 'red')}${btn('Бекор кардан', 'out')}`;
const size = (on, bad) => `<div><div class="lab">Андозаи фирма</div><div class="sz"><div class="${on === 0 ? 'on' : ''}">Хурд</div><div class="${on === 1 ? 'on' : ''}">Калон</div></div>${bad ? err(16) : ''}</div>`;
const shopReq = (a) => app(adm(0), 'Мағозаи «Баракат»', (m) => `<div class="two"><div class="col">${shopCards(m)}</div><div class="col">${photoCard(m)}${act(a)}</div></div>`, '', true);
const firmReq = (a) => app(adm(0), 'Шириниҳои Ҳисор', `<div class="two"><div class="card col">${tag(1)}${kv('Ном', 'Шириниҳои Ҳисор')}${kv('Рақами телефон', '+992 91 845 10 07')}${kv('Санаи фиристодан', '27 декабр, 16:40')}</div>${act(a)}</div>`, '', true);
const add = (tel, on, o = {}, bad) => app(adm(1), 'Илова кардани фирма', `<div class="card col" style="gap:20px;max-width:560px">${field('Номи фирма', 'Орди Суғд')}${phone(tel, o)}${size(on, bad)}${btn('Илова кардан ва фиристодани SMS')}</div>`);

const code = (v, bad, after = 'out') => `<div><div class="code">${[0, 1, 2, 3, 4, 5].map((k) => `<div class="${bad ? 'bad' : k === v.length ? 'foc' : ''}">${v[k] || '&nbsp;'}</div>`).join('')}</div>${bad ? err(bad) : ''}</div>${btn('Тасдиқ кардан')}${after === 'out' ? btn('Коди нав: баъди 42 сония', 'off') : btn('Коди нав', 'out')}`;
const sent = 'Код ба рақами +992 90 011 22 33 рафт. 5 дақиқа кор мекунад.';
const login = (o = {}, top = '') => auth(`${head('Даромадан')}${top}${phone()}${field('Парол', dots, o)}${btn('Даромадан')}<div class="row sp"><span class="lnk">Паролро фаромӯш кардам</span><span class="lnk">Бақайдгирӣ</span></div>`);
const pick = (on) => `${head('Шумо кистед?', 'Баъд рақамро бо SMS тасдиқ мекунед.')}${[['firm', 'if', 'Фирма', 'Ман мол мефурӯшам'], ['shop', 'is', 'Мағоза', 'Ман барои мағоза мол мехарам']].map(([i, c, t, s], k) => `<div class="pick ${k === on ? 'on' : ''}"><span class="ic ${c}">${icon(i, 24)}</span><div class="grow"><div class="nm">${t}</div><div class="mute">${s}</div></div>${icon('next', 20)}</div>`).join('')}`;
const num = (v, o, top = '') => auth(`${head('Рақами телефон', 'Ба ин рақам коди 6-рақама мефиристем.')}${top}${phone(v, o)}${btn('Фиристодани код')}`, { n: 1 });
const big = (i, c, t, b = '') => `<div class="col" style="gap:22px"><span class="ic ${c}" style="width:72px;height:72px;border-radius:24px">${icon(i, 34)}</span><h1>${t}</h1>${b}</div>`;
const newPass = (t, s, bad) => auth(`${head(t, s)}${field('Пароли нав', bad ? '•••••' : dots, { foc: !bad })}${field('Паролро боз нависед', bad ? '••••' : dots, { bad })}${btn('Нигоҳ доштан ва даромадан')}`);
const shopForm = (st) => auth((m) => { const w = m ? 350 : 624, e = st === 'bad', f = st === 'full' || st === 'fail';
  return `${head('Маълумоти мағоза')}${st === 'fail' ? note(13) : ''}${field('Номи мағоза', e || !f ? '' : 'Мағозаи «Баракат»', { bad: e && 10 })}
<div><div class="lab">Патент ё ҳуҷҷати андоз</div><div class="col" style="gap:10px">${f ? docs.join('').replaceAll('M9 5l7 7-7 7', 'M6 6l12 12M18 6L6 18') : ''}${f ? '' : `<div class="drop">${icon('file', 20)}<span>Интихоби файл</span></div>`}</div>${e ? err(11) : `<div class="mute" style="font-size:14px;margin-top:7px">${P[11]}</div>`}</div>
<div><div class="lab">Сурати мағоза</div>${f ? photo(w, m ? 190 : 230) : `<div class="drop">${icon('image', 20)}<span>Интихоби сурат</span></div>`}${e ? err(12) : ''}</div>
<div><div class="lab">Мағоза дар куҷост?</div>${map(w, m ? 220 : 260, !e)}${e ? err(10) : '<div class="mute" style="font-size:14px;margin-top:7px">Нуқтаро ба ҷои мағоза кашед.</div>'}</div>
${field('Суроға', f ? 'Душанбе, кӯчаи Рӯдакӣ 84' : '', { bad: e && 10 })}${btn('Фиристодани дархост')}`; }, { n: 3, wide: true });

const sw = [['#4a32f0', 'Асосӣ'], ['#15161d', 'Матн ва тугмаи сиёҳ'], ['#f4f5fa', 'Замина'], ['#7f9ff5', 'Интизор'], ['#79e6a8', 'Иҷозатдор'], ['#f2a27c', 'Радшуда'], ['#b8262b', 'Хато'], ['#626675', 'Матни иловагӣ']];
const kitBoard = (m) => { const c = (n) => `grid-template-columns:repeat(${m ? 2 : n},minmax(0,1fr))`, one = `grid-template-columns:repeat(${m ? 1 : 3},minmax(0,1fr))`; return `<div class="kit"><h1>Қисмҳои дизайн</h1><div class="g" style="${c(8)}">${sw.map(([h, t]) => `<div class="sw"><b style="background:${h}"></b><span class="nm">${h}</span><span class="mute">${t}</span></div>`).join('')}</div>
<div class="g" style="${one}"><div class="card col"><h2>Шрифт: Onest</h2><div style="font-size:42px;font-weight:700;line-height:1.1;letter-spacing:-1px">Сарлавҳа 42</div><h1>Номи саҳифа</h1><h2>Номи қисм 18</h2><div>Матни оддӣ 16: ғ ӣ қ ӯ ҳ ҷ</div><div class="mute" style="font-size:14px">Матни хурд 14</div></div>
<div class="card col"><h2>Тугмаҳо</h2>${btn('Асосӣ')}${btn('Илова кардан', 'blk', 'plus')}${btn('Дуюм', 'out')}${btn('Рад кардан', 'red', 'close')}${btn('Ғайрифаъол', 'off')}</div>
<div class="card col"><h2>Майдонҳо</h2>${field('Оддӣ', 'Матн')}${field('Интихобшуда', 'Матн', { foc: 1 })}${field('Хато', '', { bad: 10 })}</div>
<div class="card col"><h2>Нишонҳо</h2>${tag(1)}${tag(0)}${noSms}</div><div class="card col"><h2>Паёмҳо</h2>${note(23)}${note(25, 'ni', 'sms')}${note(9, 'ng', 'check')}</div>
<div class="card col"><h2>Тасвирчаҳо</h2><div class="g" style="grid-template-columns:repeat(6,1fr)">${['list', 'plus', 'out', 'user', 'shop', 'firm', 'check', 'close', 'warn', 'clock', 'file', 'image', 'lock', 'sms', 'wifi', 'pin', 'next', 'back'].map((i) => icon(i, 26)).join('')}</div></div></div></div>`; };

export const groups = [
  ['Қисмҳои дизайн', [['Рангҳо, шрифт, тугмаҳо', '', kitBoard]]],
  ['Оғоз ва бақайдгирӣ', [
    ['Саҳифаи аввал', 'AC55', auth((m) => `${head(m ? 'Farmoish' : 'Хуш омадед')}${btn('Даромадан')}${btn('Бақайдгирӣ', 'out')}`, { hero: true })],
    ['Интихоби категория', 'AC5', auth(pick(-1), { n: 0 })],
    ['Рақам', 'AC6', num('90 011 22 33', { foc: 1 })], ['Рақам нопурра', 'AC7', num('90 011', { bad: 2 })],
    ['SMS нарафт', 'AC13', num('90 011 22 33', {}, note(6))], ['Ҳадди 5 код', 'AC11', num('90 011 22 33', {}, note(5))],
    ['Код', 'AC8 AC12', auth(`${head('Коди SMS', sent)}${code('482')}`, { n: 2 })], ['Код хато', 'AC9', auth(`${head('Коди SMS', sent)}${code('482915', 3)}`, { n: 2 })],
    ['Код 5 бор хато', 'AC10', auth(`${head('Коди SMS', sent)}${code('482915', 4, 'new')}`, { n: 2 })],
    ['Дархост дар санҷиш', 'AC14', auth(big('clock', 'ik', P[7]))], ['Рақам бақайд аст', 'AC15', auth(big('user', 'ik', P[8], btn('Даромадан')))],
    ['Формаи фирма', 'AC16', auth(`${head('Маълумоти фирма')}${field('Номи фирма', 'Шириниҳои Ҳисор', { foc: 1 })}${btn('Фиристодани дархост')}`, { n: 3 })],
    ['Формаи фирма холӣ', 'AC19', auth(`${head('Маълумоти фирма')}${field('Номи фирма', '', { bad: 10 })}${btn('Фиристодани дархост')}`, { n: 3 })],
    ['Формаи мағоза', 'AC17 AC22 AC61', shopForm('')], ['Формаи мағоза пур', 'AC17', shopForm('full')], ['Формаи мағоза хатоҳо', 'AC19 AC20 AC21', shopForm('bad')], ['Формаи мағоза нарафт', 'AC23', shopForm('fail')],
    ['Дархост фиристода шуд', 'AC16 AC17', auth(big('check', 'ig', P[9]))]]],
  ['Даромад ва парол', [
    ['Даромадан', 'AC45', login()], ['Парол хато', 'AC46', login({}, note(23))], ['Даромад баста', 'AC47', login({}, note(24, 'nb', 'lock'))],
    ['Коди админ', 'AC24', auth(`${head('Коди SMS', 'Барои даромади админ код лозим аст.')}${code('7')}`)],
    ['Пароли худро гузоред', 'AC42 AC43', newPass('Пароли худро гузоред', 'Пароли SMS дигар кор намекунад. На кам аз 8 аломат.')], ['Парол мувофиқ нест', 'AC44', newPass('Пароли худро гузоред', 'На кам аз 8 аломат.', 22)],
    ['Пароли фаромӯшшуда', 'AC50', auth(`${head('Паролро фаромӯш кардам', 'Рақамеро нависед, ки бо он медароед.')}${phone('90 011 22 33', { foc: 1 })}${btn('Фиристодани код')}`)],
    ['Коди пароли нав', 'AC50 AC65', auth(`${head('Коди SMS')}${note(25, 'ni', 'sms')}${code('48')}`)], ['Пароли нав', 'AC51', newPass('Пароли нав', 'Дар дастгоҳҳои дигар аз ҳисоб мебароед.')]]],
  ['Админ', [
    ['Интизори иҷозат', 'AC26', list(0, ['Категория', 'Ном', 'Рақам', 'Фиристода шуд', ''], '130px 1fr 190px 170px 24px', wait)],
    ['Иҷозатдор', 'AC27 AC39 AC63', list(1, ['Категория', 'Ном', 'Рақам', 'Сана', 'Андоза', 'SMS'], '110px 1fr 165px 145px 70px 342px', okd)],
    ['Радшуда', 'AC27 AC41', list(2, ['Категория', 'Ном', 'Рақам', 'Сана', 'Сабаб', 'SMS'], '104px 1fr 158px 138px 160px 342px', no)],
    ['Рӯйхати холӣ', 'AC28', list(0, 0, 0, 0, [0, 57, 3])],
    ['Дархости мағоза', 'AC29 AC31', shopReq(yesno)], ['Рад кардан', 'AC34', shopReq(reason('Сурати патент хонда намешавад'))], ['Рад бе сабаб', 'AC35', shopReq(reason('', 1))],
    ['Аллакай ҷавоб дода шуд', 'AC36', shopReq(note(19, 'ni', 'check'))],
    ['Дархости фирма', 'AC30 AC32', firmReq(size(1) + yesno)], ['Андоза интихоб нашуд', 'AC33', firmReq(size(-1, 1) + yesno)],
    ['Фирмаи нав', 'AC37', add('92 700 14 25', 1)], ['Рақам банд аст', 'AC38', add('90 011 22 33', 0, { bad: 20 })]]],
  ['Профил ва ҳолатҳо', [
    ['Профили мағоза', 'AC48', app(me, 'Профил', (m) => `<div class="two"><div class="col">${shopCards(m)}</div>${photoCard(m)}</div>`)],
    ['Профили фирма', 'AC49', app(me, 'Профил', `<div class="card col" style="max-width:560px">${tag(1)}${kv('Ном', 'Шириниҳои Ҳисор')}${kv('Рақами телефон', '+992 91 845 10 07')}</div>`)],
    ['Иҷозат нест', 'AC56 AC57', auth(big('lock', 'ir', P[26], btn('Даромадан')))], ['Интернет нест', 'AC59', auth(big('wifi', 'ir', P[27]))], ['Хатои система', 'AC66', auth(big('warn', 'ir', P[28], btn('Аз нав'))) ]]],
];

// Links of the clickable sample: screen → text on the button → next screen ('*' = every screen).
export const links = {
  '*': { 'Бақайдгирӣ': 'Интихоби категория', 'Даромадан': 'Даромадан', 'Паролро фаромӯш кардам': 'Пароли фаромӯшшуда', 'Дархостҳо': 'Интизори иҷозат', 'Фирмаи нав': 'Фирмаи нав', 'Илова кардани фирма': 'Фирмаи нав', 'Баромадан': 'Саҳифаи аввал', 'Коди нав': 'Код', 'Аз нав': 'Саҳифаи аввал', 'Интихоби файл': 'Формаи мағоза пур', 'Интихоби сурат': 'Формаи мағоза пур', 'Бекор кардан': 'Дархости мағоза', 'Рад кардан': 'Рад кардан' },
  'Интихоби категория': { 'Фирма': 'Рақам', 'Мағоза': 'Рақам' }, 'Рақам': { 'Фиристодани код': 'Код' }, 'Код': { 'Тасдиқ кардан': 'Формаи мағоза' },
  'Формаи мағоза': { 'Фиристодани дархост': 'Формаи мағоза хатоҳо' }, 'Формаи мағоза хатоҳо': { 'Фиристодани дархост': 'Формаи мағоза пур' }, 'Формаи мағоза пур': { 'Фиристодани дархост': 'Дархост фиристода шуд' },
  'Даромадан': { 'Даромадан': 'Коди админ' }, 'Коди админ': { 'Тасдиқ кардан': 'Интизори иҷозат' }, 'Пароли фаромӯшшуда': { 'Фиристодани код': 'Коди пароли нав' }, 'Коди пароли нав': { 'Тасдиқ кардан': 'Пароли нав' }, 'Пароли нав': { 'Нигоҳ доштан ва даромадан': 'Профили мағоза' },
  'Дархости мағоза': { 'Иҷозат додан': 'Иҷозатдор' }, 'Дархости фирма': { 'Иҷозат додан': 'Иҷозатдор' }, 'Рад кардан': { 'Рад кардан ва фиристодани SMS': 'Радшуда' }, 'Фирмаи нав': { 'Илова кардан ва фиристодани SMS': 'Иҷозатдор' },
};
