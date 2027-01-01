import { noticeText, type FirmOrder, type Lang, type ShopOrder } from '@farmoish/contracts';
import { showDay } from '../../../lib/format';
import { Note } from '../../../ui/parts';

/** What stands at the head of the order about the delivery and the return (П-85 … П-91). Not printed. */
export function Notes({ order, side, lang }: { order: ShopOrder | FirmOrder; side: 'shop' | 'firm'; lang: Lang }) {
  const { status, confirmed, claim } = order;
  const accepted = status === 'accepted';
  const answered = claim && claim.state !== 'waiting';
  return (
    <div className="stack tight no-print">
      {status === 'claimed' && claim && <Note code={side === 'firm' ? 'P85' : 'P86'} tone="info" values={{ day: showDay(claim.answerBy, lang) }} />}
      {claim?.state === 'late' && <Note code="P87" tone="info" />}
      {claim?.state === 'rejected' && (
        claim.answerReason
          ? <Note code="P91" tone="info" values={{ reason: claim.answerReason }} />
          : <p className="note info" role="status">{noticeText('P91', lang)}</p>
      )}
      {accepted && answered && <Note code="P88" tone="info" />}
      {accepted && confirmed.firm && <Note code="P89" tone="good" icon="check" />}
      {accepted && confirmed.shop && <Note code="P90" tone="good" icon="check" />}
    </div>
  );
}
