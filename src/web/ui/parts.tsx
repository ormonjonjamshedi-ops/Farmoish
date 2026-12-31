'use client';

import { formatMessage, type MessageKey } from '@farmoish/contracts';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { useLang, useText } from '../i18n/context';
import { useEarlyText, useReady } from './hydration';
import { Icon, type IconName } from './icons';

/** The mark of the site: a delivery note with an F. The drawing files are in design/logo/final. */
export const Mark = () => (
  <svg className="mark" viewBox="10 2 44 58" aria-hidden="true">
    <path d="M20 2H44A10 10 0 0 1 54 12V60L46.67 54L39.33 60L32 54L24.67 60L17.33 54L10 60V12A10 10 0 0 1 20 2Z" fill="currentColor" />
    <path d="M19.5 16A3.5 3.5 0 0 1 23 12.5H42A3.5 3.5 0 0 1 42 19.5H26.5V25.5H37A3.5 3.5 0 0 1 37 32.5H26.5V44A3.5 3.5 0 0 1 19.5 44Z" fill="#fff" />
  </svg>
);
export const Logo = () => <span className="logo"><Mark /><span>Farmoish</span></span>;

export const Message = ({ code, values }: { code: MessageKey; values?: Record<string, string> }) => <>{formatMessage(code, useLang(), values)}</>;

/** A message about the whole screen. */
export const Note = ({ code, values, tone = 'bad', icon = 'warn' }: { code: MessageKey; values?: Record<string, string>; tone?: 'bad' | 'info' | 'good'; icon?: IconName }) => (
  <div className={`note ${tone}`} role={tone === 'bad' ? 'alert' : 'status'}><Icon name={icon} size={20} /><span><Message code={code} values={values} /></span></div>
);

/** A message about one field, tied to it by its id. */
export const FieldError = ({ id, code, values }: { id: string; code?: MessageKey; values?: Record<string, string> }) =>
  code ? <div className="error" id={id} role="alert"><Icon name="warn" size={18} /><span><Message code={code} values={values} /></span></div> : null;

type FieldProps = Omit<ComponentProps<'input'>, 'onChange' | 'prefix' | 'value' | 'ref'> & { label: string; value: string; error?: MessageKey; errorValues?: Record<string, string>; prefix?: string; end?: ReactNode; onChange: (value: string) => void };

export function Field({ label, error, errorValues, prefix, end, onChange, value, ...input }: FieldProps) {
  const id = useId();
  const ref = useEarlyText(value, onChange);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className={error ? 'input bad' : 'input'}>
        {prefix && <span className="muted">{prefix}</span>}
        <input {...input} ref={ref} value={value} id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} onChange={(e) => onChange(e.target.value)} />
        {end}
      </div>
      <FieldError id={`${id}-error`} code={error} values={errorValues} />
    </div>
  );
}

/** A longer text. It has no limit of its own: a pasted text must not be cut silently (plan D15). */
export function TextArea({ label, value, error, errorValues, onChange }: { label: string; value: string; error?: MessageKey; errorValues?: Record<string, string>; onChange: (value: string) => void }) {
  const id = useId();
  const ref = useEarlyText<HTMLTextAreaElement>(value, onChange);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className={error ? 'input bad' : 'input'}>
        <textarea ref={ref} id={id} value={value} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} onChange={(e) => onChange(e.target.value)} />
      </div>
      <FieldError id={`${id}-error`} code={error} values={errorValues} />
    </div>
  );
}

/** A password is dots until the person presses the eye; pressing it keeps the text and the cursor in the field. */
export function PasswordField(props: Omit<FieldProps, 'type' | 'prefix' | 'end'>) {
  const t = useText();
  const [shown, setShown] = useState(false);
  return (
    <Field {...props} type={shown ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} end={
      <button type="button" className="eye" aria-label={shown ? t.hidePassword : t.showPassword} onMouseDown={(e) => e.preventDefault()} onClick={() => setShown(!shown)}><Icon name={shown ? 'eyeOff' : 'eye'} /></button>
    } />
  );
}

export const PhoneField = (props: Omit<FieldProps, 'label' | 'prefix'>) => (
  <Field {...props} label={useText().phone} prefix="+992" type="tel" inputMode="numeric" maxLength={17} />
);

/** The button that sends something: while it works it says so and cannot be pressed twice. */
export function Submit({ busy, busyText, children, kind = 'primary', ...button }: ComponentProps<'button'> & { busy: boolean; busyText?: string; kind?: string }) {
  const t = useText();
  const ready = useReady();
  return (
    <button type="submit" {...button} className={`button ${kind}${busy || button.disabled ? ' off' : ''}`} disabled={busy || button.disabled || !ready}>
      {busy ? <><Icon name="spin" size={20} /><span>{busyText ?? t.wait}</span></> : children}
    </button>
  );
}

export const Heading = ({ title, children }: { title: string; children?: ReactNode }) => <div className="heading"><h1>{title}</h1>{children && <p className="muted">{children}</p>}</div>;

/** One large message with, at most, one way on. */
export const BigMessage = ({ code, icon, tone, children }: { code: MessageKey; icon: IconName; tone: 'bad' | 'info' | 'good'; children?: ReactNode }) => (
  <div className="stack"><span className={`tile big ${tone}`}><Icon name={icon} size={34} /></span><h1 role="status"><Message code={code} /></h1>{children}</div>
);

export const RoleTag = ({ role }: { role: 'firm' | 'shop' }) => {
  const t = useText();
  return <span className={`tag ${role}`}><Icon name={role} size={16} />{role === 'firm' ? t.firm : t.shop}</span>;
};
