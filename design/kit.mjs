// Styles, icons and small parts of the Farmoish design boards. Only solid fills, borders, radii, text and inline SVG are used,
// so that export.mjs can turn every frame into an editable SVG for Figma.
import fs from 'node:fs';
const spec = fs.readFileSync(new URL('../changes/001-registration-approval/spec.md', import.meta.url), 'utf8');
const rows = [...spec.matchAll(/^\| П-(\d\d) \| (.+?) \| (.+?) \|$/gm)];
export const P = Object.fromEntries(rows.map((m) => [Number(m[1]), m[2]]));
export const messagesRu = Object.fromEntries(rows.map((m) => [m[2], m[3]]));

const paths = {
  list: '<path d="M8 4h8v3H8zM8 5.5H5V21h14V5.5h-3M8.5 12h7M8.5 16h5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  out: '<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-9 16-9 16 0"/>',
  shop: '<path d="M4 12v8h16v-8M10 20v-5h4v5M5 4h14l2 5a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0z"/>',
  firm: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
  next: '<path d="M9 5l7 7-7 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', check: '<path d="M5 13l4.5 4.5L19 7"/>',
  warn: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.1"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  file: '<path d="M6 3h8l5 5v13H6zM14 3v5h5"/>', image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M4 18l5.5-5.5 4 4 2.5-2.5 4.5 4.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', sms: '<path d="M4 5h16v12H10l-4 4v-4H4zM8 11h8"/>',
  wifi: '<path d="M3 9q9-7 18 0M6.5 13q5.5-4 11 0M10 17q2-1.5 4 0M4 3l16 18"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', pin: '<path d="M12 21q-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
};
export const icon = (n, size = 22) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24">${paths[n]}</svg>`;

export const defs = `<linearGradient id="gsky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaf2ff"/><stop offset=".45" stop-color="#8fb8ff"/><stop offset="1" stop-color="#2f63ff"/></linearGradient>
<linearGradient id="gdeep" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5c8dff"/><stop offset=".5" stop-color="#1c3dff"/><stop offset="1" stop-color="#0a1fd0"/></linearGradient>
<linearGradient id="gsoft" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#bcd3ff" stop-opacity=".1"/></linearGradient>`;
// The folded blue ribbons behind everything.
export const waves = (cls, w = 1440, h = 900) => `<svg class="${cls}" viewBox="0 0 1440 900" width="${w}" height="${h}" preserveAspectRatio="none"><rect width="1440" height="900" fill="url(#gsky)"/>
<path d="M820 0C1180 60 1330 240 1440 210V900H760C1120 700 1180 330 820 0z" fill="url(#gdeep)"/><path d="M0 560C300 380 560 640 820 560S1240 420 1440 640V900H0z" fill="url(#gdeep)"/>
<path d="M0 690C260 500 520 760 800 660S1260 560 1440 760V900H0z" fill="url(#gsoft)"/><path d="M880 0C1240 110 1260 460 1010 700C1220 420 1150 150 880 0z" fill="url(#gsoft)"/></svg>`;

// The deep side of the sign-in sheet; white text on it stays readable.
export const ribbons = (cls, w, h) => `<svg class="${cls}" viewBox="0 0 640 820" width="${w}" height="${h}" preserveAspectRatio="none"><rect width="640" height="820" fill="#1a2be0"/>
<path d="M0 0H640V250C470 90 260 330 0 190z" fill="url(#gsky)"/><path d="M0 120C240 330 430 60 640 210V420C440 240 250 520 0 330z" fill="url(#gdeep)"/><path d="M0 150C250 350 430 90 640 235V300C430 160 250 420 0 230z" fill="url(#gsoft)"/>
<path d="M640 330C470 420 420 640 150 820H640z" fill="#1220b8"/></svg>`;
export const map = (w, h, pin = true) => `<svg class="map" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#e9eef3"/>
<path d="M${w * 0.62} 0h${w * 0.2}v${h * 0.34}h-${w * 0.2}z" fill="#cfe9d3"/><path d="M0 ${h * 0.62}h${w * 0.24}v${h * 0.38}H0z" fill="#cfe9d3"/>
<path d="M${w * 0.9} 0C${w * 0.78} ${h * 0.4} ${w * 0.98} ${h * 0.6} ${w * 0.86} ${h}" stroke="#a9cdf5" stroke-width="16" fill="none"/>
<path d="M0 ${h * 0.2}H${w}M0 ${h * 0.8}H${w}M${w * 0.14} 0V${h}M${w * 0.7} 0V${h}M${w * 0.24} ${h * 0.5}L${w * 0.7} ${h * 0.4}" stroke="#ffffff" stroke-width="7" fill="none"/><path d="M0 ${h * 0.56}L${w} ${h * 0.44}M${w * 0.42} 0L${w * 0.5} ${h}" stroke="#ffd98a" stroke-width="11" fill="none"/>
${pin ? `<path d="M${w * 0.47} ${h * 0.52}q-19-20-19-35a19 19 0 0 1 38 0q0 15-19 35z" fill="#4a32f0"/><circle cx="${w * 0.47}" cy="${h * 0.52 - 35}" r="7" fill="#ffffff"/>` : ''}</svg>`;
export const photo = (w, h) => `<svg class="map" viewBox="0 0 400 240" width="${w}" height="${h}" preserveAspectRatio="none"><rect width="400" height="240" fill="#bcd3ff"/><rect y="196" width="400" height="44" fill="#d5d9e4"/><rect x="60" y="62" width="280" height="140" fill="#fff"/>
<rect x="60" y="40" width="280" height="30" fill="#4a32f0"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M${60 + k * 40} 70h40v18a20 20 0 0 1-40 0z" fill="${k % 2 ? '#ffffff' : '#f29a6b'}"/>`).join('')}<rect x="80" y="118" width="120" height="60" fill="#dfe8ff"/><rect x="236" y="116" width="70" height="86" fill="#2b2d38"/>
<circle cx="104" cy="164" r="13" fill="#5fd894"/><circle cx="134" cy="164" r="13" fill="#ffd05c"/><circle cx="164" cy="164" r="13" fill="#f29a6b"/></svg>`;

export const css = `*{box-sizing:border-box;margin:0;padding:0}
.f{position:relative;width:1440px;min-height:900px;color:#15161d;font:400 16px/1.4 'Onest Variable';overflow:hidden;background:#dfe9ff}.f.m{width:390px;min-height:844px}
.f h1{font-size:32px;line-height:1.15;font-weight:700;letter-spacing:-.6px}.m h1{font-size:26px}.f h2{font-size:18px;font-weight:650}.mute{color:#626675}.i{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}
.bg{position:absolute;left:0;top:0;width:100%;height:100%}.row{display:flex;align-items:center;gap:12px}.sp{justify-content:space-between}.col{display:grid;gap:16px;align-content:start}.grow{flex:1;min-width:0}
.logo{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:750;letter-spacing:-.5px}.mark{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#15161d;color:#fff}
.lang{display:flex;padding:4px;border-radius:14px;background:#eceef4;font-size:14px}.lang span{padding:7px 12px;border-radius:10px;color:#565a68}.lang .on{background:#fff;color:#15161d;font-weight:600}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 22px;border-radius:16px;font-weight:600;text-align:center;border:1.5px solid transparent}.pri{background:#4a32f0;color:#fff}.blk{background:#15161d;color:#fff}.out{background:#fff;border-color:#c5c9d6}.off{background:#e6e8ef;color:#626675}.red{background:#fff;color:#b8262b;border-color:#eeb0b0}.sm{white-space:nowrap;min-height:40px;padding:0 14px;border-radius:12px;font-size:14px}
.lnk{color:#4a32f0;font-weight:600}.lab{font-weight:550;margin-bottom:7px}.in{display:flex;align-items:center;gap:8px;min-height:54px;padding:0 16px;border-radius:16px;border:1.5px solid #c5c9d6;background:#fff}.in.foc{border:2px solid #4a32f0}.in.bad{border:2px solid #d5363b}.err{display:flex;gap:6px;align-items:flex-start;margin-top:7px;color:#b8262b;font-size:14px}
.note{display:flex;gap:10px;align-items:flex-start;padding:14px 16px;border-radius:16px;font-size:15px}.nb{background:#fde9e9;color:#9d1f24}.ni{background:#e9ecff;color:#2f1fb8}.ng{background:#dcf8e8;color:#0d5c33}
.card{background:#fff;border-radius:22px;padding:22px}.m .card{padding:18px}
.tag{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:10px;font-size:14px;font-weight:550;white-space:nowrap}.ts{background:#e6ebff;color:#2f1fb8}.tf{background:#ffe9dc;color:#8a3c12}.tr{background:#fde3e3;color:#9d1f24}.tg{background:#dcf8e8;color:#0d5c33}
/* sign-in and registration */
.au{position:relative;display:flex;margin:40px;min-height:820px;border-radius:36px;background:#fff;overflow:hidden}.au .side{position:relative;width:640px;overflow:hidden;color:#fff}.au .txt{position:absolute;left:52px;right:52px;bottom:52px}.au .big{font-size:42px;line-height:1.12;font-weight:700;letter-spacing:-1px}
.au .main{flex:1;display:flex;flex-direction:column;padding:36px 48px}.au .mid{width:440px;margin:auto;padding:28px 0}.au .wide{width:624px}
.m .au{display:block;margin:0;min-height:844px;border-radius:0;background:transparent}.m .main{padding:0}.m .top{padding:16px 20px 24px}.m .mid,.m .wide{width:390px;margin:0;padding:26px 20px 32px;min-height:762px;border-radius:30px 30px 0 0;background:#fff}
.steps{display:grid;gap:14px;margin-top:30px}.step{display:flex;gap:14px;align-items:center;font-size:18px}.dot{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#fff;color:#2036e8;font-weight:700;font-size:16px}.step.no .dot{background:#4a68ff;color:#fff}.bar{display:flex;gap:6px;margin-bottom:20px}.bar b{flex:1;height:5px;border-radius:3px;background:#e0e3ec}.bar .on{background:#4a32f0}
.card>.tag{justify-self:start}.hero{height:400px;padding:236px 24px 0;color:#fff}.m .hero .big{font-size:36px}.m .hero+.mid{min-height:372px}.pick{display:flex;gap:16px;align-items:center;padding:18px;border-radius:20px;border:1.5px solid #c5c9d6;background:#fff}.pick.on{border:2px solid #4a32f0;background:#f4f2ff}.ic{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;flex:none}.is{background:#e6ebff;color:#2f1fb8}.if{background:#ffe9dc;color:#8a3c12}.ig{background:#dcf8e8;color:#0d5c33}.ir{background:#fde3e3;color:#9d1f24}.ik{background:#e9ecff;color:#2f1fb8}
.code{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}.code div{display:grid;place-items:center;height:64px;border-radius:16px;border:1.5px solid #c5c9d6;font-size:26px;font-weight:650;background:#fff}.code .foc{border:2px solid #4a32f0}.code .bad{border:2px solid #d5363b}
.map{display:block;border-radius:18px}.fl{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:#f3f4f9}.drop{display:flex;gap:10px;align-items:center;justify-content:center;min-height:56px;border-radius:16px;border:1.5px dashed #9297a8;color:#2f1fb8;font-weight:600}
.sw{display:grid;gap:6px;font-size:14px}.sw b{height:84px;border-radius:18px;border:1px solid #dfe2ec}.kit{position:relative;padding:48px;display:grid;gap:28px;background:#f4f5fa;min-height:900px}.m .kit{padding:20px}.g{display:grid;gap:16px;align-items:start}
/* inside */
.app{position:relative;display:flex;margin:32px;min-height:836px;border-radius:34px;background:#f4f5fa;overflow:hidden}.nav{display:flex;flex-direction:column;align-items:center;gap:10px;width:112px;padding:26px 0;background:#fff}.nv{display:grid;justify-items:center;gap:5px;font-size:12.5px;color:#565a68;text-align:center}.nav .mark{width:44px;height:44px;margin-bottom:18px;background:#4a32f0}.app>.nav>.nv:last-child{margin-top:auto}.m .app>.nav>.nv:last-child{margin-top:0}.nv .b{display:grid;place-items:center;width:48px;height:48px;border-radius:16px}.nv.on{color:#15161d;font-weight:600}.nv.on .b{background:#15161d;color:#fff}.body{flex:1;min-width:0;padding:28px 36px 36px;display:grid;gap:22px;align-content:start}
.m .app{display:block;margin:0;border-radius:0;min-height:844px}.m .body{padding:16px 16px 112px;gap:16px}.m .nav{position:absolute;left:0;right:0;bottom:0;width:390px;flex-direction:row;justify-content:space-around;padding:8px 8px 12px;border-radius:26px 26px 0 0}.m .nv .b{height:42px}.m .hd{padding:14px 16px;background:#fff}
.st{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.s{border-radius:22px;background:#fff;overflow:hidden;border:2px solid #fff}.s.on{border-color:#4a32f0}.s .h{padding:11px 18px;font-weight:600}.s .n{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 16px;font-size:34px;font-weight:700;line-height:1.1}.m .st{gap:8px}.m .s{border-radius:18px}.m .s .h{padding:9px 10px;font-size:13px;line-height:1.2;min-height:50px}.m .s .n{padding:10px;font-size:26px}
.h1c{background:#7f9ff5}.h2c{background:#79e6a8}.h3c{background:#f2a27c}
.tb{border-radius:22px;background:#fff;overflow:hidden}.tr0,.tr1{display:grid;align-items:center;gap:16px;padding:0 22px}.tr0{min-height:46px;background:#e9ebf3;color:#4c5060;font-size:14px;font-weight:550}.tr1{min-height:72px;border-top:1px solid #e9ebf3}.nm{font-weight:650}
.kv{display:grid;gap:3px}.kv b{font-weight:600;font-size:17px}.kv span{font-size:14px;color:#626675}.two{display:grid;grid-template-columns:1fr 400px;gap:20px;align-items:start}.m .two{grid-template-columns:1fr;gap:14px}.sz{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sz div{display:grid;place-items:center;min-height:56px;border-radius:16px;border:1.5px solid #c5c9d6;font-weight:600}.sz .on{border:2px solid #4a32f0;background:#f4f2ff;color:#2f1fb8}.area{min-height:104px;align-items:flex-start;padding:14px 16px}`.replace(/(\d)\.500px/g, '$1.5px');
