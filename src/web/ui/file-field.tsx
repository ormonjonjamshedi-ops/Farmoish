'use client';

import { formatMessage, MAX_DOCUMENTS, MAX_FILE_BYTES, type MessageKey } from '@farmoish/contracts';
import { useEffect, useId, useState } from 'react';
import { useLang, useText } from '../i18n/context';
import { useEarlyFiles } from './hydration';
import { Icon } from './icons';
import { FieldError } from './parts';

const PHOTO = ['image/jpeg', 'image/png'];
const DOCUMENT = [...PHOTO, 'application/pdf'];
/** What can be told before sending; the server looks at the content itself. */
const fits = (file: File, types: string[]) => types.includes(file.type) && file.size <= MAX_FILE_BYTES;

interface PickerProps { disabled?: boolean; label: string; id: string; types: string[]; many?: boolean; bad: boolean; icon: 'file' | 'image'; text: string; described?: string; onPick: (files: File[]) => void }
function Picker({ label, id, types, many, bad, icon, text, described, disabled, onPick }: PickerProps) {
  const input = useEarlyFiles(onPick);
  return (
  <div className={bad ? 'drop bad' : 'drop'}>
    <Icon name={icon} size={20} /><span aria-hidden="true">{text}</span>
    <input ref={input} id={id} type="file" disabled={disabled} aria-label={label} accept={types.join(',')} multiple={many} aria-invalid={bad} aria-describedby={described}
      onChange={(e) => {
        const files = [...(e.target.files ?? [])];
        // Emptied, so the same file can be chosen again.
        e.target.value = '';
        if (files.length) onPick(files);
      }} />
  </div>
  );
}

interface FieldProps<T> { value: T; error?: MessageKey; onChange: (value: T, error?: MessageKey) => void }

/** Up to 3 documents. What does not fit is not taken and P11 is shown (AC20). */
export function DocumentsField({ value, error, onChange }: FieldProps<File[]>) {
  const t = useText();
  const lang = useLang();
  const id = useId();

  function add(files: File[]) {
    const good = files.filter((file) => fits(file, DOCUMENT));
    const all = [...value, ...good];
    onChange(all.slice(0, MAX_DOCUMENTS), good.length < files.length || all.length > MAX_DOCUMENTS ? 'P11' : undefined);
  }

  return (
    <div>
      <label className="label" htmlFor={id}>{t.documents}</label>
      <div className="stack tight">
        {value.length > 0 && (
          <ul className="stack tight">
            {value.map((file, k) => (
              <li className="file" key={`${k}-${file.name}`}>
                <span className={file.type === 'application/pdf' ? 'tile bad' : 'tile shop'}><Icon name={file.type === 'application/pdf' ? 'file' : 'image'} /></span>
                <span className="grow strong">{file.name}</span>
                <button type="button" aria-label={`${t.remove}: ${file.name}`} onClick={() => onChange(value.filter((_, n) => n !== k))}><Icon name="close" size={20} /></button>
              </li>
            ))}
          </ul>
        )}
        {(value.length < MAX_DOCUMENTS || error) && <Picker label={t.documents} id={id} types={DOCUMENT} many bad={Boolean(error)} icon="file" text={t.chooseFile} described={`${id}-hint`} onPick={add} />}
      </div>
      <div id={`${id}-hint`}>
        <FieldError id={`${id}-error`} code={error} />
        {error !== 'P11' && <div className="hint">{formatMessage('P11', lang)}</div>}
      </div>
    </div>
  );
}

/** One picture of the shop, shown as soon as it is chosen. A wrong one gets P12 and the earlier one stays (AC21). */
/** `current` is the picture already kept, shown until another one is chosen. */
export function PhotoField({ value, error, onChange, label, current, disabled }: FieldProps<File | undefined> & { label?: string; current?: string; disabled?: boolean }) {
  const t = useText();
  const title = label ?? t.photo;
  const id = useId();
  const [address, setAddress] = useState<string>();
  useEffect(() => {
    if (!value) return setAddress(undefined);
    const url = URL.createObjectURL(value);
    setAddress(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  return (
    <div>
      <label className="label" htmlFor={id}>{title}</label>
      <div className="stack tight">
        {(address ?? current) && <img className="picture" src={address ?? current} alt="" />}
        <Picker label={title} id={id} types={PHOTO} disabled={disabled} bad={Boolean(error)} icon="image" text={value || current ? t.otherPhoto : t.choosePhoto} described={`${id}-error`}
          onPick={([file]) => (file && fits(file, PHOTO) ? onChange(file) : onChange(value, 'P12'))} />
      </div>
      <FieldError id={`${id}-error`} code={error} />
    </div>
  );
}
