// Every screen and state of feature 001, for the phone (m) and the computer. Names and numbers are made up.
import { P, icon, ribbons, shelves, mark, map, photo } from './kit.mjs';
const logo = `<div class="logo">${mark()}<span>Farmoish</span></div>`;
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
const auth = (body, { n, wide, hero } = {}) => (m) => `${ribbons('bg', m ? 390 : 1440, m ? 844 : 900)}<div class="au">${m ? '' : `<div class="side">${shelves(640)}<div class="txt">${n === undefined ? intro : steps(n)}</div></div>`}
<div class="main"><div class="row sp top">${m ? `<div class="logo" style="color:#fff">${mark()}<span>Farmoish</span></div>` : logo}${lang}</div>${m && hero ? `${shelves(390, 1)}<div class="hero">${intro}</div>` : ''}<div class="${wide ? 'mid wide' : 'mid'}">${n === undefined ? '' : m ? `<div class="bar">${names.map((_, k) => `<b class="${k <= n ? 'on' : ''}"></b>`).join('')}</div>` : ''}<div class="col" style="gap:20px">${typeof body === 'function' ? body(m) : body}</div></div></div></div>`;

const nav = (items, m) => `<div class="nav">${m ? '' : logo}${items.map(([i, t, on], k) => `<div class="nv ${on ? 'on' : ''} ${k === items.length - 1 ? 'last' : ''}">${icon(i)}<span>${t}</span></div>`).join('')}</div>`;
const app = (items, title, body, back = false) => (m) => `<div class="app">${m ? `<div class="row sp hd">${logo}${lang}</div>` : nav(items)}<div class="body"><div class="row sp"><div class="row">${back && m ? `<span data-go="Интизори иҷозат">${icon('back', 26)}</span>` : ''}<h1>${title}</h1></div>${m ? '' : lang}</div>${typeof body === 'function' ? body(m) : body}</div>${m ? nav(items, 1) : ''}</div>`;
const adm = (on) => [['list', 'Дархостҳо', on === 0], ['plus', 'Фирмаи нав', on === 1], ['out', 'Баромадан']];
const me = [['user', 'Профил', true], ['out', 'Баромадан']];

const stat = (on, n = [7, 57, 5]) => `<div class="st">${['Интизори иҷозат', 'Иҷозатдор', 'Радшуда'].map((t, k) => `<div class="s ${k === on ? 'on' : ''}" data-go="${t}"><div class="h h${k + 1}c"><span>${t}</span></div><div class="n">${n[k]}</div></div>`).join('')}</div>`;
const ico = (firm) => `<span class="ic ${firm ? 'if' : 'is'}">${icon(firm ? 'firm' : 'shop')}</span>`;
const waiting = [[0, 'Мағозаи «Баракат»', '+992 90 011 22 33', '27 декабр', '09:14'], [1, 'Шириниҳои Ҳисор', '+992 91 845 10 07', '27 декабр', '16:40'], [0, 'Мини-маркети Ҷӯра', '+992 98 730 55 12', '28 декабр', '11:05'], [0, 'Хӯроквории Қурғонтеппа, кӯчаи Айнӣ', '+992 55 220 18 46', '29 декабр', '08:32'], [1, 'Равғани Вахш', '+992 92 118 40 75', '29 декабр', '10:18'], [0, 'Дӯкони Истиқлол', '+992 93 604 27 19', '29 декабр', '12:51'], [0, 'Мағозаи «Чашма»', '+992 90 772 36 08', '29 декабр', '15:27']];
const queue = (sel) => `<div class="tb">${waiting.map(([firm, name, tel, d, h], k) => `<div class="li ${k === sel ? 'on' : ''}" data-go="${firm ? 'Дархости фирма' : 'Дархости мағоза'}">${ico(firm)}<div class="grow"><div class="nm">${name}</div><div class="mute" style="font-size:15px"><span>${firm ? 'Фирма' : 'Мағоза'}</span></div><div class="mute" style="font-size:15px">${tel}</div></div><div class="t"><div>${d}</div><div>${h}</div></div></div>`).join('')}</div>`;
const again = btn('Дубора фиристодан', 'out sm');
const noSms = `<span class="tag tr">${icon('warn', 16)}<span>${P[21]}</span></span>`;
// firm, name, phone, date, size or reason, SMS failed, may be sent again
const okd = [[1, 'Орди Суғд', '+992 92 700 14 25', '26 декабр, 10:20', 'Калон', 1, 1], [0, 'Мағозаи «Сомон»', '+992 93 415 60 08', '25 декабр, 15:02', '', 0, 1], [1, 'Нӯшокиҳои Варзоб', '+992 90 555 31 70', '24 декабр, 12:47', 'Хурд'], [0, 'Дӯкони Меҳргон', '+992 98 101 22 90', '24 декабр, 09:30', ''], [0, 'Мағозаи «Орзу»', '+992 91 260 84 33', '23 декабр, 16:12', ''], [1, 'Чойи Помир', '+992 55 907 11 26', '22 декабр, 13:45', 'Хурд'], [0, 'Мини-маркети Зарафшон', '+992 90 348 72 50', '22 декабр, 09:08', '', 0, 1], [0, 'Дӯкони Наргис', '+992 93 581 06 94', '21 декабр, 17:30', '']];
const no = [[0, 'Мағозаи «Наврӯз»', '+992 91 333 40 12', '26 декабр, 17:11', 'Сурати патент хонда намешавад', 0, 1], [1, 'Молҳои Роҳат', '+992 55 808 17 63', '25 декабр, 11:36', 'Номи фирма пурра нест', 0, 1], [0, 'Дӯкони Сино', '+992 93 220 77 41', '23 декабр, 14:08', 'Нуқта дар харита нодуруст аст', 1, 1], [0, 'Мағозаи «Субҳ»', '+992 98 446 90 15', '22 декабр, 10:55', 'Сурати мағоза нест', 0, 1], [0, 'Дӯкони Парвоз', '+992 90 675 28 81', '20 декабр, 15:19', 'Суроға пурра нест', 0, 1]];
const table = (rows, last, tpl) => (m) => m
  ? `<div class="tb">${rows.map(([firm, name, tel, d, x, bad, re]) => `<div class="li" style="align-items:flex-start">${ico(firm)}<div class="grow col" style="gap:3px"><div class="nm">${name}</div><div class="mute" style="font-size:15px">${tel}</div><div class="mute" style="font-size:15px">${d}</div>${x ? `<div>${x}</div>` : ''}${bad || re ? `<div class="col" style="gap:8px;justify-items:start;padding-top:6px">${bad ? noSms : ''}${re ? again : ''}</div>` : ''}</div></div>`).join('')}</div>`
  : `<div class="tb"><div class="tr0" style="grid-template-columns:${tpl}">${['Ном', 'Рақам', 'Сана', last, 'SMS', ''].map((c) => `<span>${c}</span>`).join('')}</div>${rows.map(([firm, name, tel, d, x, bad, re]) => `<div class="tr1" style="grid-template-columns:${tpl}"><div class="row">${ico(firm).replace('class="ic', 'style="width:40px;height:40px;border-radius:12px" class="ic')}<div class="grow"><div class="nm">${name}</div><div class="mute" style="font-size:14px"><span>${firm ? 'Фирма' : 'Мағоза'}</span></div></div></div><div>${tel}</div><div>${d}</div><div>${x ? `<span>${x}</span>` : ''}</div><div>${bad ? noSms : ''}</div><div>${re ? again : ''}</div></div>`).join('')}</div>`;
const list = (on, body, n) => app(adm(0), 'Дархостҳо', (m) => `${stat(on, n)}${typeof body === 'function' ? body(m) : body}`);
const empty = `<div class="card col" style="justify-items:center;padding:96px 20px"><span class="ic ik">${icon('check')}</span><div class="mute">${P[14]}</div></div>`;
const bar = (w, h = 14) => `<div class="sk" style="width:${w}px;height:${h}px"></div>`;
const skeleton = (m) => `<div class="${m ? '' : 'split'}"><div class="tb">${[190, 150, 170, 210, 140, 180, 160].map((w) => `<div class="li"><div class="sk" style="width:48px;height:48px;border-radius:15px"></div><div class="grow col" style="gap:10px">${bar(w)}${bar(120)}</div>${bar(56)}</div>`).join('')}</div>${m ? '' : `<div class="card col">${bar(220, 22)}${bar(150)}${bar(476, 60)}${bar(476, 60)}${bar(476, 150)}${bar(476, 52)}</div>`}</div>`;

const kv = (l, v) => `<div class="kv"><span>${l}</span><b>${v}</b></div>`;
const docs = ['patent-1.jpg', 'patent-2.jpg', 'andoz.pdf'].map((f, k) => `<div class="fl"><span class="ic ${k === 2 ? 'ir' : 'is'}">${icon(k === 2 ? 'file' : 'image')}</span><div class="grow"><div class="nm">${f}</div><div class="mute" style="font-size:14px">${['2,4 МБ', '3,1 МБ', '640 КБ'][k]}</div></div>${icon('next', 20)}</div>`);
const shopCards = () => `<div class="card col">${tag(0)}${kv('Ном', 'Мағозаи «Баракат»')}${kv('Рақами телефон', '+992 90 011 22 33')}</div><div class="card col"><h2>Ҳуҷҷатҳо</h2>${docs.join('')}</div><div class="card col"><h2>Ҷойгиршавӣ</h2>${map(322, 200)}${kv('Суроға', 'Душанбе, кӯчаи Рӯдакӣ 84')}</div>`;
const photoCard = (m) => `<div class="card col"><h2>Сурати мағоза</h2>${photo(m ? 322 : 356, m ? 193 : 214)}</div>`;
const yesno = `<div class="sz"><span class="btn red">${icon('close', 20)}<span>Рад кардан</span></span><span class="btn pri">${icon('check', 20)}<span>Иҷозат додан</span></span></div>`.replaceAll('class="sz"', 'class="duo2"');
const reason = (v, bad) => `<div><div class="lab">Сабаби рад</div><div class="in area ${bad ? 'bad' : 'foc'}"><span>${v || '&nbsp;'}</span></div>${bad ? err(18) : ''}</div>${btn('Рад кардан ва фиристодани SMS', 'red')}${btn('Бекор кардан', 'out')}`;
const size = (on, bad) => `<div><div class="lab">Андозаи фирма</div><div class="sz"><div class="${on === 0 ? 'on' : ''}">Хурд</div><div class="${on === 1 ? 'on' : ''}">Калон</div></div>${bad ? err(16) : ''}</div>`;
const top = (firm, name, tel) => `<div class="row">${ico(firm)}<div class="grow"><h2>${name}</h2><div class="mute">${tel}</div></div>${tag(firm)}</div>`;
const small = docs.map((d) => d.replace('padding:10px', '').replace('class="ic', 'style="width:40px;height:40px;border-radius:12px" class="ic'));
// On a computer the open request stands beside the queue; on a phone it is a screen of its own.
const open = (k, name, inside) => (m) => m ? app(adm(0), name, inside(m), true)(m) : list(0, `<div class="split">${queue(k)}<div class="card col">${inside(m)}</div></div>`)(m);
const shopReq = (a) => open(0, 'Мағозаи «Баракат»', (m) => m ? `${shopCards()}${photoCard(m)}<div class="card col"><h2>Ҷавоб ба дархост</h2>${a}</div>`
  : `${top(0, 'Мағозаи «Баракат»', '+992 90 011 22 33')}<div class="col" style="gap:8px">${small.join('')}</div><div class="duo"><div><div class="ph">Сурати мағоза</div>${photo(231, 139)}</div><div><div class="ph">Ҷойгиршавӣ</div>${map(231, 139)}</div></div>${kv('Суроға', 'Душанбе, кӯчаи Рӯдакӣ 84')}${a}`);
const firmReq = (a) => open(1, 'Шириниҳои Ҳисор', (m) => m ? `<div class="card col">${tag(1)}${kv('Ном', 'Шириниҳои Ҳисор')}${kv('Рақами телефон', '+992 91 845 10 07')}${kv('Санаи фиристодан', '27 декабр, 16:40')}</div><div class="card col"><h2>Ҷавоб ба дархост</h2>${a}</div>`
  : `${top(1, 'Шириниҳои Ҳисор', '+992 91 845 10 07')}${kv('Санаи фиристодан', '27 декабр, 16:40')}${a}`);
const after = `<div class="card col"><h2>Баъд чӣ мешавад</h2>${[['user', 'Ҳисоби фирма дарҳол кушода мешавад'], ['sms', 'Ба рақами фирма SMS бо парол меравад'], ['lock', 'Фирма дар даромади якум пароли худро мегузорад']].map(([i, t]) => `<div class="row"><span class="ic ik">${icon(i)}</span><div class="grow">${t}</div></div>`).join('')}</div>`;
const add = (tel, on, o = {}, bad) => app(adm(1), 'Илова кардани фирма', `<div class="two"><div class="card col" style="gap:20px">${field('Номи фирма', 'Орди Суғд')}${phone(tel, o)}${size(on, bad)}${btn('Илова кардани фирма')}</div>${after}</div>`);
const pro = (firm, name, tel, m) => `<div class="pro">${ribbons('bg', m ? 358 : 1140, m ? 110 : 140)}<div class="in2">${ico(firm).replace('width:48px', 'width:64px')}<div><h2>${name}</h2><div>${tel}</div></div></div></div>`;

const code = (v, bad, next = 'out') => `<div><div class="code">${[0, 1, 2, 3, 4, 5].map((k) => `<div class="${bad ? 'bad' : k === v.length ? 'foc' : ''}">${v[k] || '&nbsp;'}</div>`).join('')}</div>${bad ? err(bad) : ''}</div>${btn('Тасдиқ кардан')}${next === 'out' ? btn('Коди нав: баъди 42 сония', 'off') : btn('Коди нав', 'out')}`;
const sent = 'Код ба рақами +992 90 011 22 33 рафт. 5 дақиқа кор мекунад.';
const busy = (t) => btn(t, 'off', 'spin');
const login = (o = {}, msg = '', load) => auth(`${head('Даромадан')}${msg}${phone()}${field('Парол', dots, o)}${load ? busy('Лаҳзае интизор шавед…') : btn('Даромадан')}<div class="row sp"><span class="lnk">Паролро фаромӯш кардам</span><span class="lnk">Бақайдгирӣ</span></div>`);
const pick = (on) => `${head('Шумо кистед?', 'Баъд рақамро бо SMS тасдиқ мекунед.')}${[['firm', 'if', 'Фирма', 'Ман мол мефурӯшам'], ['shop', 'is', 'Мағоза', 'Ман барои мағоза мол мехарам']].map(([i, c, t, s], k) => `<div class="pick ${k === on ? 'on' : ''}"><span class="ic ${c}">${icon(i, 24)}</span><div class="grow"><div class="nm">${t}</div><div class="mute">${s}</div></div>${icon('next', 20)}</div>`).join('')}`;
const num = (v, o, top = '') => auth(`${head('Рақами телефон', 'Ба ин рақам коди 6-рақама мефиристем.')}${top}${phone(v, o)}${btn('Фиристодани код')}`, { n: 1 });
const big = (i, c, t, b = '') => `<div class="col" style="gap:22px"><span class="ic ${c}" style="width:72px;height:72px;border-radius:24px">${icon(i, 34)}</span><h1>${t}</h1>${b}</div>`;
const newPass = (t, s, bad) => auth(`${head(t, s)}${field('Пароли нав', bad ? '•••••' : dots, { foc: !bad })}${field('Паролро боз нависед', bad ? '••••' : dots, { bad })}${btn('Нигоҳ доштан ва даромадан')}`);
const shopForm = (st) => auth((m) => { const w = m ? 350 : 624, e = st === 'bad', f = ['full', 'fail', 'send'].includes(st);
  return `${head('Маълумоти мағоза')}${st === 'fail' ? note(13) : ''}${field('Номи мағоза', e || !f ? '' : 'Мағозаи «Баракат»', { bad: e && 10 })}
<div><div class="lab">Патент ё ҳуҷҷати андоз</div><div class="col" style="gap:10px">${f ? docs.join('').replaceAll('M9 5l7 7-7 7', 'M6 6l12 12M18 6L6 18') : ''}${f ? '' : `<div class="drop">${icon('file', 20)}<span>Интихоби файл</span></div>`}</div>${e ? err(11) : `<div class="mute" style="font-size:14px;margin-top:7px">${P[11]}</div>`}</div>
<div><div class="lab">Сурати мағоза</div>${f ? photo(w, m ? 190 : 230) : `<div class="drop">${icon('image', 20)}<span>Интихоби сурат</span></div>`}${e ? err(12) : ''}</div>
<div><div class="lab">Мағоза дар куҷост?</div>${map(w, m ? 220 : 260, !e)}${e ? err(10) : '<div class="mute" style="font-size:14px;margin-top:7px">Нуқтаро ба ҷои мағоза кашед.</div>'}</div>
${field('Суроға', f ? 'Душанбе, кӯчаи Рӯдакӣ 84' : '', { bad: e && 10 })}${st === 'send' ? busy('Фиристода мешавад…') : btn('Фиристодани дархост')}`; }, { n: 3, wide: true });

const sw = [['#4a32f0', 'Асосӣ'], ['#15161d', 'Матн'], ['#f4f5fa', 'Замина'], ['#e2e8ff', 'Интизор'], ['#dcf8e8', 'Иҷозатдор'], ['#ffe9dc', 'Радшуда'], ['#b8262b', 'Хато'], ['#626675', 'Матни иловагӣ']];
const kitBoard = (m) => { const c = (n) => `grid-template-columns:repeat(${m ? 2 : n},minmax(0,1fr))`, one = `grid-template-columns:repeat(${m ? 1 : 3},minmax(0,1fr))`; return `<div class="kit"><h1>Қисмҳои дизайн</h1><div class="g" style="${c(8)}">${sw.map(([h, t]) => `<div class="sw"><b style="background:${h}"></b><span class="nm">${h}</span><span class="mute">${t}</span></div>`).join('')}</div>
<div class="g" style="${one}"><div class="card col"><h2>Шрифт: Onest</h2><div style="font-size:42px;font-weight:700;line-height:1.1;letter-spacing:-1px">Сарлавҳа 42</div><h1>Номи саҳифа</h1><h2>Номи қисм 18</h2><div>Матни оддӣ 16: ғ ӣ қ ӯ ҳ ҷ</div><div class="mute" style="font-size:14px">Матни хурд 14</div></div>
<div class="card col"><h2>Тугмаҳо</h2>${btn('Асосӣ')}${btn('Муш дар болояш', 'hov')}${btn('Бо клавиатура интихоб шуд', 'fcs')}${busy('Фиристода мешавад…')}${btn('Дуюм', 'out')}${btn('Рад кардан', 'red', 'close')}${btn('Ғайрифаъол', 'off')}</div>
<div class="card col"><h2>Майдонҳо</h2>${field('Оддӣ', 'Матн')}${field('Интихобшуда', 'Матн', { foc: 1 })}${field('Хато', '', { bad: 10 })}</div>
<div class="card col"><h2>Нишонҳо</h2>${tag(1)}${tag(0)}${noSms}</div><div class="card col"><h2>Паёмҳо</h2>${note(23)}${note(25, 'ni', 'sms')}${note(9, 'ng', 'check')}</div>
<div class="card col"><h2>Тасвирчаҳо</h2><div class="g" style="grid-template-columns:repeat(6,1fr)">${['list', 'plus', 'out', 'user', 'shop', 'firm', 'check', 'close', 'warn', 'clock', 'file', 'image', 'lock', 'sms', 'wifi', 'pin', 'next', 'back'].map((i) => icon(i, 26)).join('')}</div></div></div></div>`; };

export const groups = [
  ['Қисмҳои дизайн', [['Рангҳо, шрифт, тугмаҳо', '', kitBoard]]],
  ['Оғоз ва бақайдгирӣ', [
    ['Саҳифаи аввал', 'AC55', auth(`${head('Хуш омадед')}${btn('Даромадан')}${btn('Бақайдгирӣ', 'out')}`, { hero: true })],
    ['Интихоби категория', 'AC5', auth(pick(-1), { n: 0 })],
    ['Рақам', 'AC6', num('90 011 22 33', { foc: 1 })], ['Рақам нопурра', 'AC7', num('90 011', { bad: 2 })],
    ['SMS нарафт', 'AC13', num('90 011 22 33', {}, note(6))], ['Ҳадди 5 код', 'AC11', num('90 011 22 33', {}, note(5))],
    ['Код', 'AC8 AC12', auth(`${head('Коди SMS', sent)}${code('482')}`, { n: 2 })], ['Код хато', 'AC9', auth(`${head('Коди SMS', sent)}${code('482915', 3)}`, { n: 2 })],
    ['Код 5 бор хато', 'AC10', auth(`${head('Коди SMS', sent)}${code('482915', 4, 'new')}`, { n: 2 })],
    ['Дархост дар санҷиш', 'AC14', auth(big('clock', 'ik', P[7]))], ['Рақам бақайд аст', 'AC15', auth(big('user', 'ik', P[8], btn('Даромадан')))],
    ['Формаи фирма', 'AC16', auth(`${head('Маълумоти фирма')}${field('Номи фирма', 'Шириниҳои Ҳисор', { foc: 1 })}${btn('Фиристодани дархост')}`, { n: 3 })],
    ['Формаи фирма холӣ', 'AC19', auth(`${head('Маълумоти фирма')}${field('Номи фирма', '', { bad: 10 })}${btn('Фиристодани дархост')}`, { n: 3 })],
    ['Формаи мағоза', 'AC17 AC22 AC61', shopForm('')], ['Формаи мағоза пур', 'AC17', shopForm('full')], ['Формаи мағоза меравад', 'AC17', shopForm('send')], ['Формаи мағоза хатоҳо', 'AC19 AC20 AC21', shopForm('bad')], ['Формаи мағоза нарафт', 'AC23', shopForm('fail')],
    ['Дархост фиристода шуд', 'AC16 AC17', auth(big('check', 'ig', P[9]))]]],
  ['Даромад ва парол', [
    ['Даромадан', 'AC45', login()], ['Даромад санҷида мешавад', 'AC45', login({}, '', 1)], ['Парол хато', 'AC46', login({}, note(23))], ['Даромад баста', 'AC47', login({}, note(24, 'nb', 'lock'))],
    ['Коди админ', 'AC24', auth(`${head('Коди SMS', 'Барои даромади админ код лозим аст.')}${code('7')}`)],
    ['Пароли худро гузоред', 'AC42 AC43', newPass('Пароли худро гузоред', 'Пароли SMS дигар кор намекунад. На кам аз 8 аломат.')], ['Парол мувофиқ нест', 'AC44', newPass('Пароли худро гузоред', 'На кам аз 8 аломат.', 22)],
    ['Пароли фаромӯшшуда', 'AC50', auth(`${head('Паролро фаромӯш кардам', 'Рақамеро нависед, ки бо он медароед.')}${phone('90 011 22 33', { foc: 1 })}${btn('Фиристодани код')}`)],
    ['Коди пароли нав', 'AC50 AC65', auth(`${head('Коди SMS')}${note(25, 'ni', 'sms')}${code('48')}`)], ['Пароли нав', 'AC51', newPass('Пароли нав', 'Дар дастгоҳҳои дигар аз ҳисоб мебароед.')]]],
  ['Админ', [
    ['Интизори иҷозат', 'AC26', (m) => m ? list(0, queue(-1))(m) : list(0, `<div class="split">${queue(-1)}<div class="card col" style="justify-items:center;padding:200px 20px"><span class="ic ik">${icon('list')}</span><div class="mute">Дархостро интихоб кунед</div></div></div>`)(m)],
    ['Рӯйхат бор мешавад', 'AC26', list(0, skeleton, [bar(34, 35), bar(48, 35), bar(34, 35)])],
    ['Иҷозатдор', 'AC27 AC39 AC63', list(1, table(okd, 'Андоза', '1fr 160px 150px 70px 186px 178px'))],
    ['Радшуда', 'AC27 AC41', list(2, table(no, 'Сабаб', '1fr 152px 142px 150px 186px 178px'))],
    ['Рӯйхати холӣ', 'AC28', list(0, empty, [0, 57, 5])],
    ['Дархости мағоза', 'AC29 AC31', shopReq(yesno)], ['Рад кардан', 'AC34', shopReq(reason('Сурати патент хонда намешавад'))], ['Рад бе сабаб', 'AC35', shopReq(reason('', 1))],
    ['Аллакай ҷавоб дода шуд', 'AC36', shopReq(note(19, 'ni', 'check'))],
    ['Дархости фирма', 'AC30 AC32', firmReq(size(1) + yesno)], ['Андоза интихоб нашуд', 'AC33', firmReq(size(-1, 1) + yesno)],
    ['Фирмаи нав', 'AC37', add('92 700 14 25', 1)], ['Рақам банд аст', 'AC38', add('90 011 22 33', 0, { bad: 20 })]]],
  ['Профил ва ҳолатҳо', [
    ['Профили мағоза', 'AC48', app(me, 'Профил', (m) => `${pro(0, 'Мағозаи «Баракат»', '+992 90 011 22 33', m)}<div class="two"><div class="col"><div class="card col"><h2>Ҳуҷҷатҳо</h2>${docs.join('')}</div><div class="card col"><h2>Ҷойгиршавӣ</h2>${map(m ? 322 : 676, m ? 200 : 260)}${kv('Суроға', 'Душанбе, кӯчаи Рӯдакӣ 84')}</div></div>${photoCard(m)}</div>`)],
    ['Профили фирма', 'AC49', app(me, 'Профил', (m) => `${pro(1, 'Шириниҳои Ҳисор', '+992 91 845 10 07', m)}<div class="card col">${kv('Ном', 'Шириниҳои Ҳисор')}${kv('Рақами телефон', '+992 91 845 10 07')}</div>`)],
    ['Иҷозат нест', 'AC56 AC57', auth(big('lock', 'ir', P[26], btn('Даромадан')))], ['Интернет нест', 'AC59', auth(big('wifi', 'ir', P[27]))], ['Хатои система', 'AC66', auth(big('warn', 'ir', P[28], btn('Аз нав'))) ]]],
];

export const links = {
  '*': { 'Бақайдгирӣ': 'Интихоби категория', 'Даромадан': 'Даромадан', 'Паролро фаромӯш кардам': 'Пароли фаромӯшшуда', 'Дархостҳо': 'Интизори иҷозат', 'Фирмаи нав': 'Фирмаи нав', 'Баромадан': 'Саҳифаи аввал', 'Коди нав': 'Код', 'Аз нав': 'Саҳифаи аввал', 'Интихоби файл': 'Формаи мағоза пур', 'Интихоби сурат': 'Формаи мағоза пур', 'Бекор кардан': 'Дархости мағоза', 'Рад кардан': 'Рад кардан' },
  'Интихоби категория': { 'Фирма': 'Рақам', 'Мағоза': 'Рақам' }, 'Рақам': { 'Фиристодани код': 'Код' }, 'Код': { 'Тасдиқ кардан': 'Формаи мағоза' },
  'Формаи мағоза': { 'Фиристодани дархост': 'Формаи мағоза хатоҳо' }, 'Формаи мағоза хатоҳо': { 'Фиристодани дархост': 'Формаи мағоза пур' }, 'Формаи мағоза пур': { 'Фиристодани дархост': 'Дархост фиристода шуд' },
  'Даромадан': { 'Даромадан': 'Коди админ' }, 'Коди админ': { 'Тасдиқ кардан': 'Интизори иҷозат' }, 'Пароли фаромӯшшуда': { 'Фиристодани код': 'Коди пароли нав' }, 'Коди пароли нав': { 'Тасдиқ кардан': 'Пароли нав' }, 'Пароли нав': { 'Нигоҳ доштан ва даромадан': 'Профили мағоза' },
  'Дархости мағоза': { 'Иҷозат додан': 'Иҷозатдор' }, 'Дархости фирма': { 'Иҷозат додан': 'Иҷозатдор' }, 'Рад кардан': { 'Рад кардан ва фиристодани SMS': 'Радшуда' }, 'Фирмаи нав': { 'Илова кардани фирма': 'Иҷозатдор' },
};
