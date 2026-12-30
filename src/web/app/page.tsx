import Link from 'next/link';
import { currentLang } from '../i18n/lang';
import { ui } from '../i18n/ui';
import { AuthShell } from '../ui/auth-shell';
import { Logo } from '../ui/parts';

/** Without an account nothing but the two actions is shown (AC55). */
export default async function Home() {
  const t = ui[await currentLang()];
  return (
    <AuthShell hero>
      <div className="stack">
        <h1><span className="on-phone"><Logo /></span><span className="on-computer">{t.welcome}</span></h1>
        <Link className="button primary" href="/login">{t.signIn}</Link>
        <Link className="button plain" href="/register">{t.register}</Link>
      </div>
    </AuthShell>
  );
}
