'use client';

import { parseQuantity, unitPrice, UNITS, type MessageKey, type ShopProduct, type ShopProductPage, type Unit } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useText } from '../../../../i18n/context';
import { callApi } from '../../../../lib/api';
import { FieldError, Note, Submit } from '../../../../ui/parts';
import { Quantity } from '../../../../ui/quantity';
import { Failure, useSend } from '../../../../ui/send';

/** randomUUID needs HTTPS, this works without. */
const newKey = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))).toString(16));

/** Unit, quantity and «Ба корзина». One tap adds once; what was typed stays after a failure (003-AC15 … AC20). */
export function Add({ product, inBasket }: { product: ShopProduct; inBasket: Record<Unit, number> }) {
  const t = useText();
  const router = useRouter();
  const units = UNITS.filter((unit) => unitPrice(product, unit) !== null);
  const [unit, setUnit] = useState<Unit | undefined>(units.length === 1 ? units[0] : undefined);
  const [quantity, setQuantity] = useState('1');
  const [there, setThere] = useState(inBasket);
  const [key, setKey] = useState(newKey);
  const [added, setAdded] = useState(false);
  const [wrong, setWrong] = useState<MessageKey>();
  const { busy, failure, setFailure, send } = useSend();

  /** A new choice is a new add, with its own key. */
  function changed() {
    setKey(newKey());
    setAdded(false);
    setWrong(undefined);
    setFailure(undefined);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setAdded(false);
    setWrong(undefined);
    if (!unit) return setWrong('P46');
    const count = parseQuantity(quantity);
    if (count === null) return setWrong('P44');
    void send(async () => {
      const result = await callApi<{ quantity: number }>('POST', '/shop/lines', {
        key, productId: product.id, unit, quantity: count, seenPrice: unitPrice(product, unit), seenPieces: unit === 'box' ? product.piecesPerBox : null,
      });
      if (result.ok) {
        setThere((now) => ({ ...now, [unit]: result.data.quantity }));
        setAdded(true);
        setKey(newKey());
        // Pages the browser keeps for its way back show the basket as it was.
        router.refresh();
        return;
      }
      // The answer may have been lost after the add worked: the shop sees what is there before it taps again (plan D6).
      if (result.code === 'P28') {
        const page = await callApi<ShopProductPage>('GET', `/shop/products/${product.id}`);
        if (page.ok) setThere(page.data.inBasket);
      }
      return result;
    });
  }

  const inside = UNITS.filter((u) => there[u] > 0).map((u) => `${there[u]} ${u === 'box' ? t.boxShort : t.pieceShort}`);
  return (
    <form className="card" onSubmit={submit} noValidate>
      <fieldset className="plain-set">
        <legend className="label">{t.unit}</legend>
        <div className="choices">
          {units.map((u) => (
            <label key={u} className="choice">
              <input type="radio" name="unit" value={u} checked={unit === u} onChange={() => { setUnit(u); changed(); }} />
              {u === 'box' ? t.boxUnit : t.pieceUnit}
            </label>
          ))}
        </div>
        <FieldError id="unit-error" code={wrong === 'P46' ? wrong : undefined} />
      </fieldset>
      <Quantity label={t.quantity} value={quantity} onChange={(value) => { setQuantity(value); changed(); }}
        error={wrong === 'P44' ? wrong : failure?.code === 'P47' || failure?.code === 'P44' ? failure.code : undefined} errorValues={failure?.params} />
      {inside.length > 0 && <p className="muted">{t.inBasket.replace('{n}', inside.join(', '))}</p>}
      {added && <Note code="P43" tone="good" icon="check" />}
      {failure && failure.code !== 'P47' && failure.code !== 'P44' && <Failure failure={failure} />}
      <Submit busy={busy}>{t.toBasket}</Submit>
    </form>
  );
}
