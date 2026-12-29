// Throwaway (T15): two looks for the owner to choose from, with made-up requests. Deleted after the choice.
import { notFound } from 'next/navigation';
import './variants.css';

const requests = [
  { role: 'Мағоза', name: 'Мағозаи «Баракат»', phone: '+992 90 011 22 33', date: '27 декабр, 09:14' },
  { role: 'Фирма', name: 'Шириниҳои Ҳисор', phone: '+992 91 845 10 07', date: '27 декабр, 16:40' },
  { role: 'Мағоза', name: 'Мини-маркети Ҷӯра', phone: '+992 98 730 55 12', date: '28 декабр, 11:05' },
  { role: 'Мағоза', name: 'Хӯроквории Қурғонтеппа, кӯчаи Айнӣ', phone: '+992 55 220 18 46', date: '29 декабр, 08:32' },
];

function Login() {
  return (
    <div className="v-login">
      <div className="v-brand">
        <span className="v-logo">Farmoish</span>
        <p>Молро аз фирма бе занг фармоиш диҳед.</p>
      </div>
      <form className="v-form">
        <h1>Даромадан</h1>
        <label htmlFor="phone">Рақами телефон</label>
        <div className="v-phone"><span>+992</span><input id="phone" inputMode="numeric" defaultValue="90 011 22 33" /></div>
        <label htmlFor="password">Парол</label>
        <input id="password" type="password" defaultValue="12345678" />
        <button type="button" className="v-main">Даромадан</button>
        <a href="#forgot">Паролро фаромӯш кардам</a>
        <a href="#register">Бақайдгирӣ</a>
      </form>
    </div>
  );
}

function List() {
  return (
    <div className="v-list">
      <div className="v-top"><span className="v-logo">Farmoish</span><a href="#out">Баромадан</a></div>
      <div className="v-body">
        <div className="v-head"><h1>Дархостҳо</h1><button type="button" className="v-main">Илова кардани фирма</button></div>
        <nav><a href="#p" aria-current="page">Интизори иҷозат</a><a href="#a">Иҷозатдор</a><a href="#r">Радшуда</a></nav>
        <ul>
          {requests.map((r) => (
            <li key={r.phone}>
              <a href="#open">
                <span className={`v-role ${r.role === 'Фирма' ? 'firm' : 'shop'}`}>{r.role}</span>
                <strong>{r.name}</strong><span className="v-tel">{r.phone}</span><time>{r.date}</time>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default async function Variant({ params }: { params: Promise<{ variant: string; screen: string }> }) {
  const { variant, screen } = await params;
  if (!['1', '2'].includes(variant) || !['login', 'list'].includes(screen)) notFound();
  return <div className={`v v${variant}`}>{screen === 'login' ? <Login /> : <List />}</div>;
}
