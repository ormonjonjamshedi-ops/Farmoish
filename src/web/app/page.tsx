import Link from 'next/link';
import { currentLang } from '../i18n/lang';
import { ui } from '../i18n/ui';

/** Without an account nothing but the two actions is shown (AC55). */
export default async function Home() {
  const t = ui[await currentLang()];
  return (
    <section>
      <h1>{t.intro}</h1>
      <Link className="button primary" href="/login">{t.signIn}</Link>
      <Link className="button" href="/register">{t.register}</Link>
    </section>
  );
}
