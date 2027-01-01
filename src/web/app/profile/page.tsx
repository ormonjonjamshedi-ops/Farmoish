import { redirect } from 'next/navigation';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { currentAccount, homeOf } from '../../lib/server-api';
import { mapTiles } from '../../lib/tiles';
import { PhotoCard, ShopCards, WhoCard } from '../../ui/account-cards';
import { AppShell } from '../../ui/app-shell';
import { LogoCard } from './logo';
import { PaymentCard } from './payment';

/** A firm sees its name, number (AC49) and logo (002-AC28), a shop also its documents, place and photo (AC48). */
export default async function Profile() {
  const me = await currentAccount();
  if (me.role === 'admin') redirect(homeOf(me));
  const t = ui[await currentLang()];
  return (
    <AppShell place="profile" title={t.profile} role={me.role}>
      <div className="columns">
        <div className="stack">
          <WhoCard role={me.role} name={me.name} phone={me.phone} />
          {me.role === 'shop' && <ShopCards shop={me} tiles={mapTiles()} />}
        </div>
        {me.role === 'shop' ? <PhotoCard photo={me.photo} /> : (
          <div className="stack">
            <LogoCard logo={me.logo} />
            <PaymentCard payment={me.payment!} />
          </div>
        )}
      </div>
    </AppShell>
  );
}
