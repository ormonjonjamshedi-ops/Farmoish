// node design/export.mjs — draws every frame in Chrome and writes design/out: index.html, png/ and svg/ (editable in Figma).
import fs from 'node:fs';
import { chromium } from '@playwright/test';
/* global document, getComputedStyle, XMLSerializer */
import { css, defs } from './kit.mjs';
import { groups, links } from './screens.mjs';
import { missing, ru, toRu } from './ru.mjs';
const out = new URL('./out/', import.meta.url), font = new URL('../node_modules/@fontsource-variable/onest/', import.meta.url);
fs.rmSync(out, { recursive: true, force: true });
for (const d of ['png', 'svg', 'png-ru', 'svg-ru']) fs.mkdirSync(new URL(d + '/', out), { recursive: true });
const fonts = fs.readFileSync(new URL('index.css', font), 'utf8').replace(/url\(\.\/files\/([^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(new URL('files/' + f, font)).toString('base64')})`);
// The font travels inside every SVG: without it a viewer that lacks Onest falls back to a serif face.
const faces = fs.readFileSync(new URL('index.css', font), 'utf8').match(/@font-face \{[^}]+\}/g);
const svgFonts = ['latin', 'cyrillic', 'cyrillic-ext'].map((k) => { const name = `onest-${k}-wght-normal.woff2`; return faces.find((c) => c.includes(`/${name}`)).replace("'Onest Variable'", 'Onest').replace(/url\([^)]+\)/, `url(data:font/woff2;base64,${fs.readFileSync(new URL('files/' + name, font)).toString('base64')})`); }).join('');
let n = 0;
const frames = groups.flatMap(([g, list]) => list.flatMap(([name, ac, draw]) => { n++; return (g === groups[0][0] ? ['tg'] : ['tg', 'ru']).flatMap((l) => [0, 1].map((m) => ({ g, name, ac, m, l, id: `${String(n).padStart(2, '0')}-${m ? 'telefon' : 'kompyuter'}`, html: l === 'ru' ? toRu(draw(m)) : draw(m) }))); }));
const page = (body, extra = '') => `<!doctype html><html lang="tg"><meta charset="utf-8"><title>Farmoish: дизайн</title><style>${fonts}${css}${extra}</style><svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>${body}</html>`;

// Runs in the page: turns the drawn frame into plain SVG shapes and text lines.
function toSvg() {
  const root = document.querySelector('.f'), R = root.getBoundingClientRect(), r2 = (v) => Math.round(v * 100) / 100;
  const ctx = document.createElement('canvas').getContext('2d'); let clips = 0; const bad = [];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), seen = (c) => c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent';
  const shape = (b, rad, inset = 0) => { const x = b.left - R.left + inset, y = b.top - R.top + inset, w = b.width - 2 * inset, h = b.height - 2 * inset; const [a, c, d, e] = rad.map((v) => Math.max(0, Math.min(v - inset, w / 2, h / 2))).map(r2);
    if (a === c && c === d && d === e) return `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${a}"`;
    return `<path d="M${r2(x + a)} ${r2(y)}H${r2(x + w - c)}a${c} ${c} 0 0 1 ${c} ${c}V${r2(y + h - d)}a${d} ${d} 0 0 1 -${d} ${d}H${r2(x + e)}a${e} ${e} 0 0 1 -${e} -${e}V${r2(y + a)}a${a} ${a} 0 0 1 ${a} -${a}z"`; };
  const walk = (el) => { const s = getComputedStyle(el), b = el.getBoundingClientRect(); let o = '';
    if (el.tagName === 'svg') { const c = el.cloneNode(true), src = el.querySelectorAll('*'); c.querySelectorAll('*').forEach((k, i) => { const q = getComputedStyle(src[i]); if (el.classList.contains('i')) { k.setAttribute('fill', 'none'); k.setAttribute('stroke', q.stroke); k.setAttribute('stroke-width', '1.8'); k.setAttribute('stroke-linecap', 'round'); k.setAttribute('stroke-linejoin', 'round'); } });
      const v = el.viewBox.baseVal, id = `c${clips++}`; const inner = new XMLSerializer().serializeToString(c).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/ xmlns="[^"]*"/g, '');
      const rad = parseFloat(s.borderTopLeftRadius) || 0, g = `<g transform="translate(${r2(b.left - R.left)} ${r2(b.top - R.top)}) scale(${r2(b.width / v.width * 100) / 100} ${r2(b.height / v.height * 100) / 100})">${inner}</g>`;
      return el.classList.contains('i') ? g : `<clipPath id="${id}">${shape(b, [rad, rad, rad, rad])}/></clipPath><g clip-path="url(#${id})">${g}</g>`; }
    const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => parseFloat(s[`border${k}Radius`]) || 0), bw = parseFloat(s.borderLeftWidth) || 0;
    if (el !== root && s.display !== 'inline') { if (seen(s.backgroundColor) || (bw && seen(s.borderLeftColor))) o += `${shape(b, rad, bw / 2)} fill="${seen(s.backgroundColor) ? s.backgroundColor : 'none'}"${bw && seen(s.borderLeftColor) ? ` stroke="${s.borderLeftColor}" stroke-width="${bw}"${s.borderLeftStyle === 'dashed' ? ' stroke-dasharray="6 5"' : ''}` : ''}/>`;
      else if (!bw && parseFloat(s.borderTopWidth)) o += `<rect x="${r2(b.left - R.left)}" y="${r2(b.top - R.top)}" width="${r2(b.width)}" height="1" fill="${s.borderTopColor}"/>`; }
    if (!bw && parseFloat(s.borderTopWidth) && !o.includes('height="1"')) o += `<rect x="${r2(b.left - R.left)}" y="${r2(b.top - R.top)}" width="${r2(b.width)}" height="1" fill="${s.borderTopColor}"/>`;
    for (const k of el.childNodes) { if (k.nodeType === 1) o += walk(k); if (k.nodeType !== 3 || !k.data.trim()) continue;
      const lines = []; for (const w of k.data.matchAll(/[^\s\u00a0]+/g)) { const a = document.createRange(); a.setStart(k, w.index); a.setEnd(k, w.index + w[0].length); const q = a.getBoundingClientRect(), last = lines.at(-1); if (last && Math.abs(last.top - q.top) < 3) { last.t += ' ' + w[0]; last.right = q.right; } else lines.push({ t: w[0], left: q.left, right: q.right, top: q.top }); }
      ctx.font = `${s.fontWeight} ${s.fontSize} "Onest Variable"`; const up = ctx.measureText('Ҳ').fontBoundingBoxAscent;
      for (const l of lines) { if (l.right > R.right + 1 || l.left < R.left - 1) bad.push(l.t); o += `<text x="${r2(l.left - R.left)}" y="${r2(l.top - R.top + up)}" font-family="Onest" font-size="${parseFloat(s.fontSize)}" font-weight="${Math.round(s.fontWeight / 100) * 100}"${s.letterSpacing === 'normal' ? '' : ` letter-spacing="${parseFloat(s.letterSpacing)}"`} fill="${s.color}">${esc(l.t)}</text>`; } }
    if (!o) return ''; const name = el.className ? ` id="${el.className.split(' ').join('-')}"` : '';
    if (el !== root && s.overflow === 'hidden') { const id = `c${clips++}`; return `<clipPath id="${id}">${shape(b, rad)}/></clipPath><g${name} clip-path="url(#${id})">${o}</g>`; }
    return el === root ? o : `<g${name}>${o}</g>`; };
  // Text that is wider than its own box.
  for (const e of root.querySelectorAll('.btn,.in,.tag,.card,.tr1>div,.s .h,.nv,.fl')) if (e.scrollWidth > e.clientWidth + 1) bad.push('tight: ' + e.textContent.trim().slice(0, 50));
  // Anything that sticks out of the frame at the side.
  for (const e of root.querySelectorAll('div,span,h1,h2')) { const q = e.getBoundingClientRect(); if (q.right > R.right + 1 || q.left < R.left - 1) bad.push('outside: ' + (e.className || e.textContent.slice(0, 30))); }
  const body = walk(root); return { body, w: R.width, h: Math.ceil(R.height), side: root.scrollWidth > R.width && !root.querySelector('.side'), bad };
}
const wrap = (w, h, id, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><style>${svgFonts}</style>${defs}</defs><g id="${id}">${body}</g></svg>`;
const only = process.argv[2]?.split(','), browser = await chromium.launch({ channel: 'chrome' }), todo = frames.filter((f) => !only || only.includes(f.id));
let problems = 0;
await Promise.all([0, 1, 2, 3].map(async (k) => { const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const f of todo.filter((_, i) => i % 4 === k)) { await p.setContent(page(`<div class="f ${f.m ? 'm' : ''}">${f.html}</div>`)); await p.evaluate(() => document.fonts.ready);
    f.r = await p.evaluate(toSvg); if (f.r.bad.length) { problems++; console.log(f.l, f.id, f.name, f.r.bad.slice(0, 4)); }
    fs.writeFileSync(new URL(`svg${f.l === 'ru' ? '-ru' : ''}/${f.id}.svg`, out), wrap(f.r.w, f.r.h, `${f.id} ${f.name}`, f.r.body)); await p.locator('.f').screenshot({ path: new URL(`png${f.l === 'ru' ? '-ru' : ''}/${f.id}.png`, out).pathname.slice(1) }); } }));
// One file with everything, a row of frames per group, for a single drag into Figma.
for (const l of ['tg', 'ru']) {
let y = 0, W = 0, all = '', u = 0;
for (const [g] of groups) for (const m of [0, 1]) { const fs1 = todo.filter((f) => f.g === g && f.m === m && f.l === l); if (!fs1.length) continue; let x = 0, H = 0; y += 150; all += `<text x="0" y="${y - 70}" font-family="Onest" font-size="56" font-weight="700" fill="#15161d">${g}: ${m ? 'телефон' : 'компютер'}</text>`;
  for (const f of fs1) { const pre = `u${u++}`; all += `<text x="${x}" y="${y - 14}" font-family="Onest" font-size="20" font-weight="500" fill="#626675">${f.id.slice(0, 2)}. ${f.name}</text><g id="${f.id} ${f.name}" transform="translate(${x} ${y})">${f.r.body.replace(/id="c(\d+)"/g, `id="${pre}c$1"`).replace(/#c(\d+)\)/g, `#${pre}c$1)`)}</g>`; x += f.r.w + 80; H = Math.max(H, f.r.h); } W = Math.max(W, x); y += H + 60; }
fs.writeFileSync(new URL(l === 'ru' ? 'farmoish-figma-ru.svg' : 'farmoish-figma.svg', out), wrap(W, y, 'Farmoish', all));
}
const cell = (f) => `<figure><figcaption>${f.id.slice(0, 2)}. ${f.name} <i>${f.ac}</i></figcaption><img loading="lazy" src="png/${f.id}.png" alt="${f.name}" width="${f.m ? 260 : 720}"></figure>`;
fs.writeFileSync(new URL('index.html', out), page(groups.map(([g, l]) => `<h1>${g}</h1>${l.map(([name]) => `<div class="pair">${todo.filter((f) => f.g === g && f.name === name && f.l === 'tg').map(cell).join('')}</div>`).join('')}`).join(''), 'body{padding:32px;background:#eef1f8;font-family:"Onest Variable"}h1{margin:40px 0 16px}.pair{display:flex;gap:28px;align-items:flex-start;flex-wrap:wrap;margin-bottom:36px}figcaption{margin-bottom:8px;font-weight:600}figcaption i{font-style:normal;font-weight:400;color:#626675}img{display:block;height:auto;border-radius:12px;max-width:100%}'));
// A clickable sample of the site: every button leads to its next screen, nothing is sent anywhere.
const data = {}; for (const f of frames) (data[f.name] ??= {})[f.l + f.m] = f.html;
fs.writeFileSync(new URL('sinamoy.html', out), page('<div id="z"><div class="f"></div></div>', `body{margin:0;overflow-x:hidden}#z{transform-origin:0 0}[data-go],.btn:not(.off),.lnk,.pick,.nv,.lang span{cursor:pointer}`).replace('</html>', () => `<script>
const D=${JSON.stringify(data).replace(/</g, '\\u003c')},L=${JSON.stringify(links)},T=${JSON.stringify(Object.fromEntries(Object.entries(ru).map(([a, b]) => [b, a])))};let l='tg';const f=document.querySelector('.f'),z=document.getElementById('z');
function show(){const n=decodeURIComponent(location.hash.slice(1))||'Саҳифаи аввал',m=innerWidth<800?1:0,d=D[n]||D['Саҳифаи аввал'];f.className='f'+(m?' m':'');f.innerHTML=d[l+m]||d['tg'+m];f.querySelectorAll('.lang').forEach(x=>[...x.children].forEach((c,i)=>c.className=(i===1)===(l==='ru')?'on':''));const w=document.documentElement.clientWidth/(m?390:1440);z.style.transform='scale('+w+')';z.style.width=(m?390:1440)+'px';document.body.style.height=f.offsetHeight*w+'px'}
onhashchange=()=>{show();scrollTo(0,0)};onresize=show;
f.onclick=(e)=>{const g=e.target.closest('.lang span');if(g){l=g.textContent==='Русский'?'ru':'tg';show();return}
const t=e.target.closest('.btn:not(.off),.lnk,.pick,.nv,.drop,[data-go]');if(!t)return;const s=(t.querySelector('.nm')||t).textContent.trim(),k=l==='ru'?T[s]||s:s,n=decodeURIComponent(location.hash.slice(1))||'Саҳифаи аввал';const to=t.dataset.go||(L[n]||{})[k]||L['*'][k];if(to)location.hash=encodeURIComponent(to)};show();
</script></html>`));
if (missing.size) { problems++; console.log('no Russian text:', [...missing]); }
await browser.close(); console.log(`${todo.length} frames, ${problems} with problems`);
