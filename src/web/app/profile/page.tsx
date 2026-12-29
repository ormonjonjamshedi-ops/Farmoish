import { redirect } from 'next/navigation';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { currentAccount } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';

export default async function Profile() {
  const me = await currentAccount();
  if (me.role === 'admin') redirect('/admin/requests');
  const t = ui[await currentLang()];
  return <AppShell place="profile" title={t.profile}><div className="card narrow"><h2>{me.name}</h2></div></AppShell>;
}
