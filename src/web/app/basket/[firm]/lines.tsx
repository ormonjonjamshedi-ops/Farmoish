'use client';

import { parseQuantity, type Basket, type BasketLine } from '@farmoish/contracts';
import { useRef, useState } from 'react';
import { useText } from '../../../i18n/context';
import { callApi } from '../../../lib/api';
import { Icon } from '../../../ui/icons';
import { Message } from '../../../ui/parts';
import { money } from '../../../ui/product-card';
import { Quantity } from '../../../ui/quantity';
import { Failure, useSend } from '../../../ui/send';

/** The lines of one firm's basket and their sum; a change is saved at once. */
export function Lines({ basket }: { basket: Basket }) {
  const t = useText();
  const [lines, setLines] = useState(basket.lines);
  if (lines.length === 0) return <div className="empty"><span className="tile info"><Icon name="cart" /></span><Message code="P14" /></div>;
  return (
    <>
      <div className="products lines">
        {lines.map((line) => (
          <Line key={line.id} line={line}
            onSaved={(saved) => setLines((now) => now.map((l) => (l.id === saved.id ? saved : l)))}
            onRemoved={() => setLines((now) => now.filter((l) => l.id !== line.id))} />
        ))}
      </div>
      <p className="card total">{t.total}: <b>{money(t, lines.reduce((sum, l) => sum + (l.product?.sum ?? 0), 0))}</b></p>
    </>
  );
}

function Line({ line, onSaved, onRemoved }: { line: BasketLine; onSaved: (line: BasketLine) => void; onRemoved: () => void }) {
  const t = useText();
  const [typed, setTyped] = useState<string>();
  const [wrong, setWrong] = useState(false);
  const [removing, setRemoving] = useState(false);
  // One request at a time, the last typed number wins (plan D12). `saved` is unknown after a failure.
  const saved = useRef<number | null>(line.quantity);
  const next = useRef<number | null>(null);
  const running = useRef(false);
  const { busy, failure, send } = useSend();
  const shown = typed ?? String(line.quantity);

  function save(value: string) {
    const quantity = parseQuantity(value);
    setWrong(quantity === null);
    if (quantity === null) return;
    next.current = quantity;
    if (!running.current) void run();
  }

  async function run() {
    running.current = true;
    setRemoving(false);
    await send(async () => {
      while (next.current !== null) {
        const quantity: number = next.current;
        next.current = null;
        if (quantity === saved.current) continue;
        const result = await callApi<Basket>('PUT', `/shop/lines/${line.id}`, { quantity });
        if (!result.ok) {
          saved.current = null;
          next.current = null;
          return result;
        }
        saved.current = quantity;
        const fresh = result.data.lines.find((l) => l.id === line.id);
        if (fresh) onSaved(fresh);
      }
      setTyped((now) => (parseQuantity(now ?? '') === saved.current ? undefined : now));
    });
    running.current = false;
  }

  function remove() {
    setRemoving(true);
    void send(async () => {
      const result = await callApi('DELETE', `/shop/lines/${line.id}`);
      if (!result.ok) return result;
      onRemoved();
    });
  }

  const { product } = line;
  return (
    <article className="product line">
      {product ? <img className="thumb" src={`/api/files/${product.photoId}?size=small`} alt="" /> : <span className="thumb tile"><Icon name="box" size={30} /></span>}
      <div className="about">
        <span className="strong">{line.name}</span>
        {product && <span className="price">{line.unit === 'box' ? t.boxUnit : t.pieceUnit}: <b>{money(t, product.price)}</b></span>}
      </div>
      <div className="line-actions">
        {product && <Quantity label={t.quantity} value={shown} error={wrong ? 'P44' : undefined} onChange={(value) => { setTyped(value); setWrong(false); }} onDone={save} />}
        <div className="row between">
          <button type="button" className="button danger small" disabled={busy} onClick={remove}>{t.remove}</button>
          {busy && <span className="busy muted"><Icon name="spin" size={18} />{t.sending}</span>}
          {product && <b className="sum">{money(t, product.sum)}</b>}
        </div>
        <Failure failure={failure} retry={() => (removing ? remove() : save(shown))} />
      </div>
    </article>
  );
}
