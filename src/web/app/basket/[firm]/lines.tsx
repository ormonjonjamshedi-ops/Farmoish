'use client';

import { parseQuantity, type Basket, type BasketLine, type MessageKey, type Seen } from '@farmoish/contracts';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useText } from '../../../i18n/context';
import { callApi, type ApiFailure } from '../../../lib/api';
import { newKey } from '../../../lib/key';
import { changeBasket, useBasketNow } from '../../../ui/basket-now';
import { Icon } from '../../../ui/icons';
import { Message, Note } from '../../../ui/parts';
import { money } from '../../../ui/product-card';
import { Quantity } from '../../../ui/quantity';
import { Failure, useSend } from '../../../ui/send';
import { SendOrder } from './send-order';

/** The lines of one firm's basket and their sum; a change is saved at once. */
export function Lines({ basket }: { basket: Basket }) {
  const t = useText();
  const [lines, setShownLines] = useState(basket.lines);
  const [payments, setPayments] = useState(basket.payments);
  const [lost, setLost] = useState(false);
  const [changed, setChanged] = useState<MessageKey>();
  // Raised when the basket is read anew for the shop to check: its fields then start from what was read.
  const [reading, setReading] = useState(0);
  // What «Фиристодан» sends is read here, without waiting for the screen to be drawn again.
  const now = useRef(basket.lines);
  const typed = useRef(new Map<string, string>());
  const key = useRef('');

  function setLines(next: BasketLine[]) {
    now.current = next;
    setShownLines(next);
  }
  function take(read: Basket) {
    setLines(read.lines);
    setPayments(read.payments);
  }
  useBasketNow<Basket>(`/shop/baskets/${basket.firm.id}`, (read) => {
    // A basket that changed since the page was kept is another sending.
    key.current = '';
    take(read);
  });

  /**
   * Keeps the prices on the screen at the moment of the press. A quantity still being saved may bring newer ones, which the
   * shop has not seen: the API then finds the difference and nothing is sent (004-AC10).
   */
  function look() {
    const shown = now.current;
    return (): Seen[] | null => {
      const seen = shown.flatMap(({ id, product }) => {
        const line = now.current.find((l) => l.id === id);
        if (!product || !line) return [];
        const text = typed.current.get(id);
        return [{ id, quantity: text === undefined ? line.quantity : parseQuantity(text), price: product.price, pieces: product.piecesPerBox }];
      });
      return seen.every((s): s is Seen => s.quantity !== null) ? seen : null;
    };
  }

  async function readBasket(code: MessageKey): Promise<ApiFailure | void> {
    const read = await callApi<Basket>('GET', `/shop/baskets/${basket.firm.id}`);
    if (!read.ok) return read;
    take(read.data);
    typed.current.clear();
    setReading((n) => n + 1);
    setChanged(code === 'P49' ? undefined : code);
  }

  /** A line could not be changed because it is not sold any more, or not there: the basket is read as it is now (AC39). */
  async function readAgain(id: string): Promise<ApiFailure | void> {
    const read = await callApi<Basket>('GET', `/shop/baskets/${basket.firm.id}`);
    if (!read.ok) return read;
    // What was read anew is another sending, also after an answer that was lost (004-AC12).
    key.current = '';
    take(read.data);
    // A line that is still there says it itself.
    setLost(!read.data.lines.some((l) => l.id === id));
  }

  const told = <>{lost && <Note code="P41" tone="info" />}{changed && <Note code={changed} tone="info" />}</>;
  if (lines.length === 0) return <>{told}<div className="empty"><span className="tile info"><Icon name="cart" /></span><Message code="P14" /></div></>;
  return (
    <>
      {told}
      <div className="products lines">
        {lines.map((line) => (
          <Line key={`${line.id}:${reading}`} line={line} onGone={() => readAgain(line.id)}
            onTyped={(value) => typed.current.set(line.id, value)}
            onSaved={(saved) => setLines(now.current.map((l) => (l.id === saved.id ? saved : l)))}
            onRemoved={() => { typed.current.delete(line.id); setLines(now.current.filter((l) => l.id !== line.id)); }} />
        ))}
      </div>
      <p className="card total">{t.total}: <b>{money(t, lines.reduce((sum, l) => sum + (l.product?.sum ?? 0), 0))}</b></p>
      {lines.some((l) => l.product) && (
        <SendOrder firmId={basket.firm.id} payments={payments} someGone={lines.some((l) => !l.product)}
          sendKey={() => (key.current ||= newKey())} look={look} onChanged={readBasket} onSend={() => setChanged(undefined)} />
      )}
    </>
  );
}

interface LineProps { line: BasketLine; onTyped: (value: string) => void; onSaved: (line: BasketLine) => void; onRemoved: () => void; onGone: () => Promise<ApiFailure | void> }

function Line({ line, onTyped, onSaved, onRemoved, onGone }: LineProps) {
  const t = useText();
  const [typed, setTyped] = useState<string>();
  const [wrong, setWrong] = useState(false);
  const [removing, setRemoving] = useState(false);
  // One request at a time, the last typed number wins (plan D12). `saved` is unknown after a failure.
  const saved = useRef<number | null>(line.quantity);
  useEffect(() => { saved.current = line.quantity; }, [line.quantity]);
  // What the screen shows now goes with a new quantity: the notices end only for what the shop has seen.
  const { product } = line;
  const sight = useRef({ seenPrice: product?.price, seenPieces: product?.piecesPerBox });
  useEffect(() => { sight.current = { seenPrice: product?.price, seenPieces: product?.piecesPerBox }; }, [product]);
  const next = useRef<number | null>(null);
  const running = useRef(false);
  const leaving = useRef(false);
  const { busy, failure, send } = useSend();
  const shown = typed ?? String(line.quantity);

  function save(value: string) {
    if (leaving.current) return;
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
        const result = await changeBasket<Basket>('PUT', `/shop/lines/${line.id}`, { quantity, ...sight.current });
        if (!result.ok) {
          saved.current = null;
          next.current = null;
          if (result.code !== 'P41') return result;
          setTyped(undefined);
          return onGone();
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
    leaving.current = true;
    setRemoving(true);
    void send(async () => {
      const result = await changeBasket('DELETE', `/shop/lines/${line.id}`);
      leaving.current = result.ok;
      if (!result.ok) return result;
      onRemoved();
    });
  }

  /** A button of this line does not take the cursor out of its field: a number just typed would be saved first and the press lost. */
  function keepField(event: MouseEvent<HTMLElement>) {
    const pressed = event.target as Element;
    if (pressed.closest('button') && event.currentTarget.contains(document.activeElement)) event.preventDefault();
  }

  return (
    <article className="product line" onMouseDown={keepField}>
      {product ? <img className="thumb" src={`/api/files/${product.photoId}?size=small`} alt="" /> : <span className="thumb tile"><Icon name="box" size={30} /></span>}
      <div className="about">
        <span className="strong">{line.name}</span>
        {product && <span className="price">{line.unit === 'box' ? t.boxUnit : t.pieceUnit}: <b>{money(t, product.price)}</b></span>}
        {!product && <span className="price">{line.unit === 'box' ? t.boxUnit : t.pieceUnit}</span>}
      </div>
      <div className="line-actions">
        {!product && <Note code="P41" tone="info" />}
        {product && line.oldPrice !== undefined && <Note code="P42" tone="info" values={{ price: money(t, line.oldPrice) }} />}
        {product && line.oldPieces !== undefined && <Note code="P45" tone="info" icon="box" values={{ new: String(product.piecesPerBox), old: String(line.oldPieces) }} />}
        {product && <Quantity label={t.quantity} value={shown} error={wrong ? 'P44' : undefined} onChange={(value) => { setTyped(value); setWrong(false); onTyped(value); }} onDone={save} />}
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
