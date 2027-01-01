'use client';

import { CLAIM_REASONS, claimQuantity, type ClaimReason, type MessageKey, type OrderLine, type ShopOrder } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { useText } from '../../../../i18n/context';
import { callApi } from '../../../../lib/api';
import { REASON_LABEL } from '../../../../lib/reason-label';
import { useReady } from '../../../../ui/hydration';
import { FieldError, Note, Submit, TextArea } from '../../../../ui/parts';
import { money } from '../../../../ui/product-card';
import { Quantity } from '../../../../ui/quantity';
import { Failure, useSend } from '../../../../ui/send';

interface Chosen { quantity: string; reason?: ClaimReason }
type Wrong = { code: MessageKey; id?: string; values?: Record<string, string> };

/** Nothing leaves before П-74 is answered, and what is typed outlasts a refusal (005-AC13 … AC18, AC32). */
export function ReturnForm({ order }: { order: ShopOrder }) {
  const t = useText();
  const router = useRouter();
  const [chosen, setChosen] = useState<Record<string, Chosen>>({});
  const [comment, setComment] = useState('');
  const [wrong, setWrong] = useState<Wrong>();
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState(false);
  const { busy, failure, setFailure, send } = useSend();

  const lines = order.lines.flatMap((line) => {
    const pick = chosen[line.id];
    return pick ? [{ line, ...pick, count: claimQuantity(pick.quantity, line.quantity) }] : [];
  });
  const total = lines.reduce((sum, { line, count }) => sum + line.price * (count ?? 0), 0);
  const change = (id: string, next: Chosen | undefined) => {
    setWrong(undefined);
    setChosen((all) => {
      const rest = { ...all };
      if (next) rest[id] = next;
      else delete rest[id];
      return rest;
    });
  };

  function check() {
    if (!lines.length) return setWrong({ code: 'P75' });
    const unreasoned = lines.find((l) => !l.reason);
    if (unreasoned) return setWrong({ code: 'P77', id: unreasoned.line.id });
    const bad = lines.find((l) => l.count === null);
    if (bad) return setWrong({ code: 'P76', id: bad.line.id, values: { count: String(bad.line.quantity) } });
    setWrong(undefined);
    setAsking(true);
  }

  function claim() {
    void send(async () => {
      const result = await callApi('POST', `/shop/orders/${order.id}/claim`, {
        version: order.version, comment, lines: lines.map(({ line, count, reason }) => ({ id: line.id, quantity: count, reason })),
      });
      const leave = (query: string) => { setMoving(true); router.replace(`/orders/${order.id}${query}`); };
      if (result.ok) return leave('');
      if (result.code === 'P52') return leave('?moved=1');
      if (!result.field) return result;
      setAsking(false);
      setWrong({ code: result.code, values: result.params });
    });
  }

  if (asking) {
    return (
      <section className="card">
        <Note code="P74" />
        <ul className="stack">
          {lines.map(({ line, count, reason }) => (
            <li className="stack tight" key={line.id}>
              <span className="strong">{line.name}</span>
              <div className="row between wrap"><span>{count} × {money(t, line.price)}</span><b>{money(t, line.price * count!)}</b></div>
              <span className="muted">{t[REASON_LABEL[reason!]]}</span>
            </li>
          ))}
        </ul>
        {comment.trim() && <p className="comment">{t.claimComment}: {comment.trim()}</p>}
        <p className="total">{t.claimSum}: <b>{money(t, total)}</b></p>
        <Failure failure={failure} retry={claim} />
        <Submit type="button" kind="danger" busy={busy || moving} busyText={t.sending} onClick={claim}>{t.sendYes}</Submit>
        <button type="button" className="button plain" disabled={busy || moving} onClick={() => { setAsking(false); setFailure(undefined); }}>{t.no}</button>
      </section>
    );
  }
  return (
    <>
      <div className="products lines">
        {order.lines.map((line) => (
          <Line key={line.id} line={line} pick={chosen[line.id]} wrong={wrong?.id === line.id ? wrong : undefined} onChange={(next) => change(line.id, next)} />
        ))}
      </div>
      <section className="card">
        <TextArea label={t.commentOptional} value={comment} error={wrong?.code === 'P38' ? 'P38' : undefined} errorValues={wrong?.values} onChange={(value) => { setComment(value); setWrong(undefined); }} />
        <p className="total">{t.claimSum}: <b>{money(t, total)}</b></p>
        <FieldError id="claim-error" code={wrong?.code === 'P75' ? 'P75' : undefined} />
        <Submit type="button" busy={false} onClick={check}>{t.sendOrder}</Submit>
      </section>
    </>
  );
}

function Line({ line, pick, wrong, onChange }: { line: OrderLine; pick?: Chosen; wrong?: Wrong; onChange: (next: Chosen | undefined) => void }) {
  const t = useText();
  const ready = useReady();
  const id = useId();
  return (
    <fieldset className="card claim-line">
      <legend className="sr-only">{line.name}</legend>
      <label className="claim-pick">
        <input type="checkbox" aria-label={line.name} checked={Boolean(pick)} disabled={!ready} onChange={(e) => onChange(e.target.checked ? { quantity: '' } : undefined)} />
        <img className="thumb" src={`/api/files/${line.photoId}?size=small`} alt="" />
        <span className="about">
          <span className="strong">{line.name}</span>
          <span>{line.unit === 'box' ? `${t.boxUnit} · ${t.inBox.replace('{n}', String(line.piecesPerBox))}` : t.pieceUnit}</span>
          <span className="muted">{line.quantity} × {money(t, line.price)}</span>
        </span>
      </label>
      {pick && (
        <>
          <Quantity label={t.claimCount} value={pick.quantity} error={wrong?.code === 'P76' ? 'P76' : undefined} errorValues={wrong?.values} onChange={(quantity) => onChange({ ...pick, quantity })} />
          <div role="radiogroup" aria-label={t.claimWhy} aria-describedby={wrong?.code === 'P77' ? id : undefined}>
            <span className="label">{t.claimWhy}</span>
            <div className="choices three">
              {CLAIM_REASONS.map((reason) => (
                <label className="choice" key={reason}>
                  <input type="radio" name={id} checked={pick.reason === reason} onChange={() => onChange({ ...pick, reason })} />
                  <span>{t[REASON_LABEL[reason]]}</span>
                </label>
              ))}
            </div>
            <FieldError id={id} code={wrong?.code === 'P77' ? 'P77' : undefined} />
          </div>
        </>
      )}
    </fieldset>
  );
}
