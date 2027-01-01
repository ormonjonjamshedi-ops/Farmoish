'use client';

import { parseQuantity, type DraftLine, type MessageKey, type OrderDraft, type Payment } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useText } from '../../../../i18n/context';
import { callApi } from '../../../../lib/api';
import { FieldError, Message, Note, Submit } from '../../../../ui/parts';
import { PaymentChoice } from '../../../../ui/payment-choice';
import { money } from '../../../../ui/product-card';
import { Quantity } from '../../../../ui/quantity';
import { Failure, useSend } from '../../../../ui/send';

/** Nothing is saved until «Нигоҳ доштан»: what is typed and taken out lives here and outlasts a new reading (004-AC21 … AC28). */
export function ChangeForm({ draft }: { draft: OrderDraft }) {
  const t = useText();
  const router = useRouter();
  const [now, setNow] = useState(draft);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [removed, setRemoved] = useState<string[]>([]);
  const [payment, setPayment] = useState<Payment>(draft.payment);
  const [problem, setProblem] = useState<MessageKey>();
  const [moving, setMoving] = useState(false);
  const { busy, failure, send } = useSend();

  const lines = now.lines.filter((line) => !removed.includes(line.id));
  const sold = lines.flatMap((line) => (line.now ? [{ ...line, now: line.now, quantity: parseQuantity(typed[line.id] ?? String(line.quantity)) }] : []));
  const gone = lines.filter((line) => !line.now).map((line) => line.id);
  // A payment the firm no longer takes is not chosen any more (AC28).
  const chosen = now.payments.includes(payment) ? payment : undefined;

  function leave(query = '') {
    setMoving(true);
    router.replace(`/orders/${now.id}${query}`);
  }

  function save() {
    setProblem(undefined);
    if (!sold.length) return setProblem('P54');
    if (sold.some((line) => line.quantity === null)) return setProblem('P44');
    if (!chosen) return setProblem('P49');
    void send(async () => {
      const seen = sold.map((line) => ({ id: line.id, quantity: line.quantity, price: line.now.price, pieces: line.now.piecesPerBox }));
      const result = await callApi<{ changed: boolean }>('PUT', `/shop/orders/${now.id}`, { version: now.version, payment: chosen, seen, gone });
      if (result.ok) return leave(result.data.changed ? '?changed=1' : '');
      if (result.code === 'P52') return leave('?moved=1');
      if (result.code !== 'P53' && result.code !== 'P49') return result;
      const fresh = await callApi<OrderDraft>('GET', `/shop/orders/${now.id}/draft`);
      if (!fresh.ok) return fresh.code === 'P52' ? leave('?moved=1') : fresh;
      setNow(fresh.data);
      setProblem(result.code);
    });
  }

  return (
    <>
      {problem === 'P53' && <Note code="P53" tone="info" />}
      <div className="products lines">
        {lines.map((line) => (
          <Line key={line.id} line={line} value={typed[line.id] ?? String(line.quantity)} wrong={problem === 'P44'}
            onType={(value) => { setTyped((all) => ({ ...all, [line.id]: value })); setProblem(undefined); }}
            onRemove={() => { setRemoved((all) => [...all, line.id]); setProblem(undefined); }} />
        ))}
      </div>
      <p className="card total">{t.total}: <b>{money(t, sold.reduce((sum, line) => sum + line.now.price * (line.quantity ?? 0), 0))}</b></p>
      <section className="card">
        <PaymentChoice payments={now.payments} value={chosen} error={problem === 'P49' ? problem : undefined} onChange={(next) => { setPayment(next); setProblem(undefined); }} />
        {gone.length > 0 && sold.length > 0 && <p className="muted"><Message code="P51" /></p>}
        <FieldError id="change-error" code={problem === 'P54' ? problem : undefined} />
        <Failure failure={failure} retry={save} />
        <Submit type="button" busy={busy || moving} busyText={t.sending} onClick={save}>{t.save}</Submit>
      </section>
    </>
  );
}

function Line({ line, value, wrong, onType, onRemove }: { line: DraftLine; value: string; wrong: boolean; onType: (value: string) => void; onRemove: () => void }) {
  const t = useText();
  const { now } = line;
  const quantity = parseQuantity(value);
  return (
    <article className="product line">
      <img className="thumb" src={`/api/files/${line.photoId}?size=small`} alt="" />
      <div className="about">
        <span className="strong">{line.name}</span>
        <span className="price">{line.unit === 'box' ? t.boxUnit : t.pieceUnit}{now && <>: <b>{money(t, now.price)}</b></>}</span>
        {now?.piecesPerBox && <span className="price muted">{t.inBox.replace('{n}', String(now.piecesPerBox))}</span>}
      </div>
      <div className="line-actions">
        {!now && <Note code="P41" tone="info" />}
        {now && line.oldPrice !== undefined && <Note code="P42" tone="info" values={{ price: money(t, line.oldPrice) }} />}
        {now && line.oldPieces !== undefined && <Note code="P45" tone="info" icon="box" values={{ new: String(now.piecesPerBox), old: String(line.oldPieces) }} />}
        {now && <Quantity label={t.quantity} value={value} error={wrong && quantity === null ? 'P44' : undefined} onChange={onType} />}
        <div className="row between">
          <button type="button" className="button danger small" onClick={onRemove}>{t.remove}</button>
          {now && quantity !== null && <b className="sum">{money(t, now.price * quantity)}</b>}
        </div>
      </div>
    </article>
  );
}
