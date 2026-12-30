import Link from 'next/link';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { AuthShell } from '../../ui/auth-shell';
import { BigMessage } from '../../ui/parts';

export default async function NoAccess() {
  const t = ui[await currentLang()];
  return (
    <AuthShell>
      <BigMessage code="P26" icon="lock" tone="bad"><Link className="button primary" href="/login">{t.signIn}</Link></BigMessage>
    </AuthShell>
  );
}
