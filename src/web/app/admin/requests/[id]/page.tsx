import { currentLang } from '../../../../i18n/lang';
import { ui } from '../../../../i18n/ui';
import { showDate } from '../../../../lib/format';
import { listOf, type RequestDetails } from '../../../../lib/requests';
import { readApi } from '../../../../lib/server-api';
import { mapTiles } from '../../../../lib/tiles';
import { Fact, FirmCard, PhotoCard, ShopCards, WhoCard } from '../../../../ui/account-cards';
import { AppShell } from '../../../../ui/app-shell';
import { Answer } from './answer';
import { Block } from './block';
import { Months } from './months';

/** Everything the admin needs to answer one request (AC29, AC30). */
export default async function OneRequest({ params }: { params: Promise<{ id: string }> }) {
  const lang = await currentLang();
  const t = ui[lang];
  const request = await readApi<RequestDetails>(`/admin/accounts/${encodeURIComponent((await params).id)}`);
  const shop = request.role === 'shop';
  const member = request.status === 'approved' || request.status === 'blocked';
  return (
    <AppShell place="requests" title={request.name} back={listOf(request.status)}>
      <div className="columns">
        <div className="stack">
          <WhoCard role={request.role} name={request.name} phone={request.phone}>
            <Fact name={t.sentDate}>{showDate(request.submittedAt, lang)}</Fact>
            {request.size && <Fact name={t.firmSize}>{t[request.size]}</Fact>}
          </WhoCard>
          {shop && <ShopCards shop={request} tiles={mapTiles()} />}
        </div>
        <div className="stack">
          {shop && <PhotoCard photo={request.photo} />}
          {!shop && request.status === 'approved' && <FirmCard id={request.id} logo={request.logo} />}
          <Answer request={request} />
          {!shop && member && <Months firmId={request.id} lang={lang} />}
          {member && <Block key={request.status} account={request} />}
        </div>
      </div>
    </AppShell>
  );
}
