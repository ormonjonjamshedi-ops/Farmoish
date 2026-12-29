import Link from 'next/link';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { AuthShell } from '../../ui/auth-shell';
import { Icon } from '../../ui/icons';
import { Heading } from '../../ui/parts';

export default async function Category() {
  const t = ui[await currentLang()];
  const choices = [['firm', t.firm, t.firmHint], ['shop', t.shop, t.shopHint]] as const;
  return (
    <AuthShell step={0}>
      <div className="stack">
        <Heading title={t.whoAreYou}>{t.whoHint}</Heading>
        {choices.map(([role, name, hint]) => (
          <Link key={role} className="pick" href={`/register/${role}`}>
            <span className={`tile ${role}`}><Icon name={role} size={24} /></span>
            <span className="grow"><span className="strong">{name}</span><span className="muted">{hint}</span></span>
            <Icon name="next" size={20} />
          </Link>
        ))}
      </div>
    </AuthShell>
  );
}
