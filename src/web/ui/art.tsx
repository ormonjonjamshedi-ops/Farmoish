/** The blue ribbons of the chosen look. Each picture has its own gradient names, because they share one page. */
const Gradients = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#eaf2ff" /><stop offset=".45" stopColor="#8fb8ff" /><stop offset="1" stopColor="#2f63ff" /></linearGradient>
    <linearGradient id={`${id}-deep`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5c8dff" /><stop offset=".5" stopColor="#1c3dff" /><stop offset="1" stopColor="#0a1fd0" /></linearGradient>
    <linearGradient id={`${id}-soft`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#bcd3ff" stopOpacity=".1" /></linearGradient>
  </defs>
);

export const Waves = () => (
  <svg className="bg" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
    <Gradients id="w" /><rect width="1440" height="900" fill="url(#w-sky)" />
    <path d="M820 0C1180 60 1330 240 1440 210V900H760C1120 700 1180 330 820 0z" fill="url(#w-deep)" /><path d="M0 560C300 380 560 640 820 560S1240 420 1440 640V900H0z" fill="url(#w-deep)" />
    <path d="M0 690C260 500 520 760 800 660S1260 560 1440 760V900H0z" fill="url(#w-soft)" /><path d="M880 0C1240 110 1260 460 1010 700C1220 420 1150 150 880 0z" fill="url(#w-soft)" />
  </svg>
);

export const Ribbons = ({ id }: { id: string }) => (
  <svg className="bg" viewBox="0 0 640 820" preserveAspectRatio="none" aria-hidden="true">
    <Gradients id={id} /><rect width="640" height="820" fill="#1a2be0" />
    <path d="M0 0H640V250C470 90 260 330 0 190z" fill={`url(#${id}-sky)`} /><path d="M0 120C240 330 430 60 640 210V420C440 240 250 520 0 330z" fill={`url(#${id}-deep)`} />
    <path d="M0 150C250 350 430 90 640 235V300C430 160 250 420 0 230z" fill={`url(#${id}-soft)`} /><path d="M640 330C470 420 420 640 150 820H640z" fill="#1220b8" />
  </svg>
);
