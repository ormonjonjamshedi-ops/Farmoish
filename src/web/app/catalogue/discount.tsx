'use client';

import type { ComponentProps } from 'react';
import { useText } from '../../i18n/context';
import { Field } from '../../ui/parts';

type Bound = Pick<ComponentProps<typeof Field>, 'value' | 'onChange' | 'error' | 'errorValues'>;

/** The box price for a while: a lower price and its last day, both or neither (R-054). */
export function DiscountFields({ price, until, today, onRemove }: { price: Bound; until: Bound; today: string; onRemove: () => void }) {
  const t = useText();
  return (
    <fieldset className="plain-set stack tight">
      <legend className="label">{t.discount}</legend>
      <Field label={t.discountPrice} inputMode="decimal" {...price} />
      <Field label={t.discountDay} type="date" min={today} {...until} />
      {(price.value || until.value) && <button type="button" className="link" onClick={onRemove}>{t.discountRemove}</button>}
    </fieldset>
  );
}
