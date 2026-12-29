import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { AppShell } from '../../../ui/app-shell';

export default async function Requests() {
  return <AppShell place="requests" title={ui[await currentLang()].requests}>{null}</AppShell>;
}
