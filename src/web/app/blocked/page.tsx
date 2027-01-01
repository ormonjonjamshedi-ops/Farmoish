import { redirect } from 'next/navigation';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { currentAccount, homeOf } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { Note } from '../../ui/parts';

/** What a blocked person sees instead of the firms, a catalogue and the basket: only P58 (004-AC52). */
export default async function Blocked() {
  const me = await currentAccount();
  if (me.role === 'admin' || !me.blockReason) redirect(homeOf(me));
  return (
    <AppShell place="blocked" title={ui[await currentLang()].statusBlocked} role={me.role}>
      <Note code="P58" icon="lock" values={{ reason: me.blockReason }} />
    </AppShell>
  );
}
