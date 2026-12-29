import { currentLang } from '../../../../i18n/lang';
import { ui } from '../../../../i18n/ui';
import { AppShell } from '../../../../ui/app-shell';
import { NewFirm } from './new-firm';

export default async function AddFirm() {
  return <AppShell place="new-firm" title={ui[await currentLang()].addFirm}><NewFirm /></AppShell>;
}
