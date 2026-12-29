// Shop shelves with goods, drawn by hand in SVG: the one picture of the site.
const c = { pine: '#0a4d45', leaf: '#2f8f6b', tomato: '#e8502f', apricot: '#ffb23e', plum: '#7a2f55', milk: '#ffffff', wheat: '#f3dcae', crust: '#d08a3c', sky: '#8fc3da' };

// Every item stands on y = 0 and grows upwards.
const Tea = ({ body = c.pine, label = c.apricot }) => (
  <g><rect x="0" y="-92" width="62" height="92" rx="4" fill={body} /><rect x="5" y="-104" width="52" height="14" rx="4" fill={label} />
    <circle cx="31" cy="-48" r="20" fill={label} /><path d="M31 -34c-13-8-10-22 0-28c10 6 13 20 0 28z" fill={body} /></g>
);
const Oil = () => (
  <g><rect x="16" y="-138" width="18" height="16" rx="3" fill={c.tomato} /><path d="M17-122h16v14c0 10 15 12 15 30v68q0 10-10 10H12q-10 0-10-10v-68c0-18 15-20 15-30z" fill={c.apricot} />
    <rect x="2" y="-66" width="46" height="38" fill={c.milk} /><circle cx="25" cy="-47" r="11" fill={c.tomato} /></g>
);
const Flour = () => (
  <g><path d="M6-118q42 10 86 0l-5 16q12 50 5 102H5q-7-52 6-102z" fill={c.milk} /><path d="M11-102h76" stroke={c.sky} strokeWidth="4" />
    <path d="M49-28v-46M49-60q-14-2-15-15q14 1 15 15q1-14 15-15q-1 13-15 15M49-42q-14-2-15-15q14 1 15 15q1-14 15-15q-1 13-15 15" stroke={c.crust} strokeWidth="4" fill={c.apricot} strokeLinejoin="round" /></g>
);
const Can = ({ body = c.tomato }) => (
  <g><rect x="0" y="-56" width="46" height="56" rx="4" fill={body} /><rect x="0" y="-42" width="46" height="26" fill={c.milk} /><circle cx="23" cy="-29" r="8" fill={body} /><rect x="2" y="-59" width="42" height="5" rx="2" fill={c.sky} /></g>
);
const Cans = ({ body = c.tomato }) => (
  <g><Can body={body} /><g transform="translate(50)"><Can body={body} /></g><g transform="translate(25 -59)"><Can body={body} /></g></g>
);
const Melon = () => (
  <g><circle cx="50" cy="-49" r="49" fill={c.leaf} /><path d="M50-98q-52 49 0 98M50-98q52 49 0 98M50-98v98" stroke={c.pine} strokeWidth="7" strokeLinejoin="bevel" fill="none" /></g>
);
const Bread = () => (
  <g><circle cx="48" cy="-48" r="48" fill={c.crust} /><circle cx="48" cy="-48" r="31" fill={c.wheat} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx="48" cy="-67" r="3.4" fill={c.crust} transform={`rotate(${a} 48 -48)`} />)}<circle cx="48" cy="-48" r="4" fill={c.crust} /></g>
);
const Juice = ({ body = c.apricot, fruit = c.tomato }) => (
  <g><path d="M0-112l10-16h36l10 16z" fill={c.milk} /><rect x="0" y="-112" width="56" height="112" fill={body} /><circle cx="28" cy="-50" r="19" fill={fruit} /><path d="M28-69q3-13 15-13q-2 12-15 13z" fill={c.pine} /></g>
);
const Jar = ({ jam = c.plum }) => (
  <g><rect x="6" y="-82" width="48" height="14" rx="3" fill={c.apricot} /><rect x="0" y="-70" width="60" height="70" rx="11" fill={jam} /><rect x="10" y="-50" width="40" height="28" rx="2" fill={c.milk} /></g>
);
const Box = () => (
  <g><rect width="118" height="76" y="-76" fill={c.crust} /><rect x="49" y="-76" width="20" height="76" fill={c.wheat} /><rect x="10" y="-26" width="28" height="15" fill={c.milk} /></g>
);
const Pot = () => (
  <g><path d="M92-52q26-6 22-32" stroke={c.tomato} strokeWidth="11" fill="none" strokeLinecap="round" /><path d="M18-62q-26 2-14 34q6 12 20 10" stroke={c.tomato} strokeWidth="8" fill="none" />
    <ellipse cx="56" cy="-39" rx="42" ry="39" fill={c.tomato} /><rect x="36" y="-84" width="40" height="9" rx="4" fill={c.milk} /><circle cx="56" cy="-90" r="6" fill={c.milk} /><circle cx="56" cy="-39" r="15" fill={c.milk} /><circle cx="56" cy="-39" r="7" fill={c.apricot} /></g>
);

const at = (x: number, item: React.ReactNode) => <g key={x} transform={`translate(${x})`}>{item}</g>;
// Items past 824 fill the wall on wide screens and are cut off on narrow ones.
const rows = [
  [at(24, <Juice />), at(84, <Juice body={c.leaf} fruit={c.apricot} />), at(166, <Tea />), at(232, <Tea body={c.tomato} label={c.wheat} />), at(298, <Tea />), at(392, <Bread />), at(494, <Bread />), at(622, <Jar />), at(688, <Jar jam={c.tomato} />), at(754, <Jar jam={c.leaf} />), at(862, <Flour />), at(964, <Flour />)],
  [at(20, <Flour />), at(122, <Flour />), at(250, <Oil />), at(306, <Oil />), at(362, <Oil />), at(446, <Pot />), at(596, <Cans />), at(706, <Cans body={c.leaf} />), at(848, <Juice />), at(908, <Juice body={c.tomato} fruit={c.apricot} />), at(968, <Juice />)],
  [at(26, <Box />), at(170, <Melon />), at(274, <Melon />), at(404, <Cans body={c.plum} />), at(524, <Tea body={c.apricot} label={c.pine} />), at(590, <Tea body={c.apricot} label={c.pine} />), at(680, <Box />), at(844, <Bread />), at(946, <Bread />)],
  // The phone shows this one: its first five items fit 360 px.
  [at(20, <Flour />), at(120, <Oil />), at(174, <Oil />), at(244, <Pot />), at(376, <Cans />), at(500, <Tea />), at(566, <Tea body={c.tomato} label={c.wheat} />), at(650, <Bread />), at(766, <Jar />)],
];

export function Shelves({ only }: { only?: number }) {
  const shown = only === undefined ? rows.slice(0, 3) : [rows[only]];
  return (
    <svg className="v-shelves" viewBox={`0 0 824 ${shown.length * 184 + 6}`} preserveAspectRatio={only === undefined ? 'xMinYMax meet' : 'xMinYMax slice'} aria-hidden="true">
      {shown.map((row, i) => (
        <g key={i} transform={`translate(0 ${i * 184 + 166})`}>{row}<rect x="-900" width="3600" height="12" fill={c.pine} /><rect x="-900" y="12" width="3600" height="6" fill="#b4d5de" /></g>
      ))}
    </svg>
  );
}
