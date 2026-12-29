'use client';

import type { MessageKey } from '@farmoish/contracts';
import { useId } from 'react';
import { useText } from '../i18n/context';
import { FieldError } from './parts';

export type Size = 'small' | 'large';

/** Nothing is chosen beforehand: the admin has to decide (AC33). */
export function SizeChoice({ value, error, onChange }: { value?: Size; error?: MessageKey; onChange: (size: Size) => void }) {
  const t = useText();
  const id = useId();
  return (
    <fieldset className="plain-set" aria-describedby={error ? id : undefined}>
      <legend className="label">{t.firmSize}</legend>
      <div className="choices">
        {(['small', 'large'] as const).map((size) => (
          <label className="choice" key={size}><input type="radio" name={`${id}-size`} checked={value === size} onChange={() => onChange(size)} />{t[size]}</label>
        ))}
      </div>
      <FieldError id={id} code={error} />
    </fieldset>
  );
}
