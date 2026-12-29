// Throwaway (T15): the look for the owner to judge, with made-up requests. Deleted after the choice.
import '@fontsource-variable/onest';
import { notFound } from 'next/navigation';
import { Shelves } from './shelves';
import './variants.css';

const days = [
  { day: '27 декабр', items: [
    { firm: false, name: 'Мағозаи «Баракат»', phone: '+992 90 011 22 33', time: '09:14' },
    { firm: true, name: 'Шириниҳои Ҳисор', phone: '+992 91 845 10 07', time: '16:40' }] },
  { day: '28 декабр', items: [{ firm: false, name: 'Мини-маркети Ҷӯра', phone: '+992 98 730 55 12', time: '11:05' }] },
  { day: '29 декабр', items: [{ firm: false, name: 'Хӯроквории Қурғонтеппа, кӯчаи Айнӣ', phone: '+992 55 220 18 46', time: '08:32' }] },
];

const ShopIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11v9h16v-9M10 20v-6h4v6" /><path d="M3 9l2-5h14l2 5a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0z" /></svg>
);
const FirmIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z" /><circle cx="7" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></svg>
);

function Login() {
  return (
    <div className="v-login">
      <div className="v-sign"><span className="v-logo">Farmoish</span><span className="v-langs"><b>Тоҷикӣ</b><span>Русский</span></span></div>
      <div className="v-awning" />
      <div className="v-shop">
        <div className="v-window">
          <p>Молро аз фирма бе занг фармоиш диҳед.</p>
          <div className="v-wide"><Shelves /></div><div className="v-narrow"><Shelves only={3} /></div>
        </div>
        <form className="v-door">
          <h1>Даромадан</h1>
          <label htmlFor="phone">Рақами телефон</label>
          <div className="v-field"><span>+992</span><input id="phone" type="tel" inputMode="numeric" defaultValue="90 011 22 33" /></div>
          <label htmlFor="password">Парол</label>
          <div className="v-field"><input id="password" type="password" defaultValue="12345678" /></div>
          <button type="button" className="v-main">Даромадан</button>
          <a className="v-quiet" href="#forgot">Паролро фаромӯш кардам</a>
          <a className="v-second" href="#register">Бақайдгирӣ</a>
        </form>
      </div>
    </div>
  );
}

function List() {
  return (
    <div className="v-list">
      <div className="v-sign"><span className="v-logo">Farmoish</span><a href="#out">Баромадан</a></div>
      <div className="v-awning" />
      <div className="v-body">
        <div className="v-head"><h1>Дархостҳо</h1><button type="button" className="v-main">Илова кардани фирма</button></div>
        <nav><a href="#p" aria-current="page">Интизори иҷозат</a><a href="#a">Иҷозатдор</a><a href="#r">Радшуда</a></nav>
        {days.map(({ day, items }) => (
          <section key={day}>
            <h2>{day}</h2>
            <ul>{items.map((r) => (
              <li key={r.phone}><a href="#open">
                <span className={r.firm ? 'v-icon firm' : 'v-icon'}>{r.firm ? <FirmIcon /> : <ShopIcon />}</span>
                <span className="v-name"><strong>{r.name}</strong><span>{r.firm ? 'Фирма' : 'Мағоза'}</span></span>
                <span className="v-tel">{r.phone}</span><time>{r.time}</time>
              </a></li>
            ))}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export default async function Variant({ params }: { params: Promise<{ variant: string; screen: string }> }) {
  const { variant, screen } = await params;
  if (variant !== '3' || !['login', 'list'].includes(screen)) notFound();
  return <div className="v">{screen === 'login' ? <Login /> : <List />}</div>;
}
