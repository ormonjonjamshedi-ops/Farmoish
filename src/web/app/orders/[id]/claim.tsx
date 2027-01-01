import type { Claim, Lang } from '@farmoish/contracts';
import { ui } from '../../../i18n/ui';
import { REASON_LABEL } from '../../../lib/reason-label';
import { money } from '../../../ui/product-card';

/** The goods the shop returns, under the goods of the накладной. Printed only once accepted (005-AC27, AC41). */
export function ClaimSection({ claim, lang }: { claim: Claim; lang: Lang }) {
  const t = ui[lang];
  const taken = claim.state === 'accepted' || claim.state === 'late';
  return (
    <section className={taken ? 'card' : 'card no-print'} aria-labelledby="claim-title">
      <h2 id="claim-title">{t.claimTitle}</h2>
      <ul className="stack">
        {claim.lines.map((line) => (
          <li className="order-line" key={line.id}>
            <img src={`/api/files/${line.photoId}?size=small`} alt="" />
            <div className="about">
              <span className="strong">{line.name}</span>
              <span>{line.unit === 'box' ? `${t.boxUnit} · ${t.inBox.replace('{n}', String(line.piecesPerBox))}` : t.pieceUnit}</span>
              <div className="row between wrap"><span>{line.quantity} × {money(t, line.sum / line.quantity)}</span><b>{money(t, line.sum)}</b></div>
              <span className="tag info">{t[REASON_LABEL[line.reason]]}</span>
            </div>
          </li>
        ))}
      </ul>
      {claim.comment && <p className="comment no-print">{t.claimComment}: {claim.comment}</p>}
      <p className="total">{t.claimSum}: <b>{money(t, claim.total)}</b></p>
      {claim.state === 'waiting' && <p className="total">{t.claimRest}: <b>{money(t, claim.rest)}</b></p>}
    </section>
  );
}

