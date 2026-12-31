'use client';

import { MAX_QUANTITY, parseQuantity, type MessageKey } from '@farmoish/contracts';
import { useId } from 'react';
import { useText } from '../i18n/context';
import { useEarlyText, useReady } from './hydration';
import { Icon } from './icons';
import { FieldError } from './parts';

interface Props {
  label: string;
  value: string;
  error?: MessageKey;
  errorValues?: Record<string, string>;
  onChange: (value: string) => void;
  /** Called when the number is meant: by «−», «+», Enter or leaving the field. */
  onDone?: (value: string) => void;
}

/** A number of units with «−» and «+». What is typed stays as it is; the check is the caller's. */
export function Quantity({ label, value, error, errorValues, onChange, onDone }: Props) {
  const t = useText();
  const id = useId();
  const ready = useReady();
  const input = useEarlyText(value, onChange);

  function step(by: number) {
    const now = parseQuantity(value);
    const next = String(now === null ? 1 : Math.min(MAX_QUANTITY, Math.max(1, now + by)));
    onChange(next);
    onDone?.(next);
  }

  return (
    <div className="quantity">
      <label className="label" htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" className="button plain" aria-label={t.less} disabled={!ready} onClick={() => step(-1)}><Icon name="minus" /></button>
        <div className={error ? 'input bad' : 'input'}>
          <input ref={input} id={id} inputMode="numeric" autoComplete="off" value={value} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => onChange(e.target.value)} onBlur={(e) => onDone?.(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && onDone) { e.preventDefault(); onDone(e.currentTarget.value); } }} />
        </div>
        <button type="button" className="button plain" aria-label={t.more} disabled={!ready} onClick={() => step(1)}><Icon name="plus" /></button>
      </div>
      <FieldError id={`${id}-error`} code={error} values={errorValues} />
    </div>
  );
}
