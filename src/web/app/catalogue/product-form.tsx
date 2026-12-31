'use client';

import { checkProduct, PRODUCT_FIELDS, showPrice, type Problem, type ProductField, type ProductView } from '@farmoish/contracts';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useText } from '../../i18n/context';
import { callApi } from '../../lib/api';
import { PhotoField } from '../../ui/file-field';
import { Field, Note, Submit, TextArea } from '../../ui/parts';
import { useScanner } from '../../ui/scanner';
import { Failure, useSend } from '../../ui/send';
import { DiscountFields } from './discount';

type Typed = Record<Exclude<ProductField, 'photo'>, string>;
type Errors = Partial<Record<ProductField, Problem>>;

const EMPTY: Typed = { name: '', description: '', code: '', boxPrice: '', piecesPerBox: '', piecePrice: '', discountPrice: '', discountUntil: '' };

const price = (dirams: number | null | undefined) => (typeof dirams === 'number' ? showPrice(dirams) : '');
const typedFrom = (p: ProductView): Typed => ({
  name: p.name, description: p.description, code: p.code ?? '', boxPrice: price(p.boxPrice), piecesPerBox: String(p.piecesPerBox ?? ''),
  piecePrice: price(p.piecePrice), discountPrice: price(p.discount?.price), discountUntil: p.discount?.until ?? '',
});

/** The same form is one product, however often it is sent (AC37). randomUUID needs HTTPS, this works without. */
const newKey = () =>
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))).toString(16));

/** A new product, or a change of `product`. `today` is the server's date in Dushanbe, the one the discount is judged by. */
export function ProductForm({ today, product }: { today: string; product?: ProductView }) {
  const t = useText();
  const [key] = useState(newKey);
  const [opened] = useState<Typed>(() => (product ? typedFrom(product) : EMPTY));
  const [typed, setTyped] = useState(opened);
  const [photo, setPhoto] = useState<File>();
  const [errors, setErrors] = useState<Errors>({});
  const [takenBy, setTakenBy] = useState<string>();
  const { busy, failure, setFailure, send } = useSend();

  const set = (name: keyof Typed) => (value: string) => setTyped((now) => ({ ...now, [name]: value }));
  const bind = (name: keyof Typed) => ({ value: typed[name], onChange: set(name), error: errors[name]?.code, errorValues: errors[name]?.params });

  const scanner = useScanner(set('code'));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFailure(undefined);
    setTakenBy(undefined);
    const form = { ...typed, photo: Boolean(photo ?? product) };
    // The discount may have ended since the form was opened. One nobody touched is judged by the server alone, by its own clock (AC39).
    const untouched = opened.discountPrice !== '' && typed.discountPrice === opened.discountPrice && typed.discountUntil === opened.discountUntil;
    const checked = checkProduct(untouched ? { ...form, discountPrice: '', discountUntil: '' } : form, today);
    setErrors(checked.ok ? {} : checked.errors);
    if (!checked.ok) return;
    void send(async () => {
      const body = new FormData();
      body.append('key', key);
      for (const [name, value] of Object.entries(typed)) body.append(name, value);
      if (photo) body.append('photo', photo);
      const result = await (product ? callApi('PUT', `/products/${product.id}`, body) : callApi('POST', '/products', body));
      // A full load that replaces the form in the history, so «Back» cannot bring the old one back (plan D7).
      if (result.ok) return void window.location.replace('/catalogue');
      const field = PRODUCT_FIELDS.find((f) => f === result.field);
      if (!field || result.code === 'P28') return result;
      setErrors({ [field]: { code: result.code, params: result.params } });
      setTakenBy(result.productId);
    });
  }

  return (
    <form className="card narrow" onSubmit={onSubmit} noValidate>
      <Failure failure={failure} />
      <div>
        <PhotoField label={t.productPhoto} value={photo} current={product && `/api/files/${product.photoId}`} error={errors.photo?.code} onChange={(file, error) => {
          setPhoto(file);
          setErrors((now) => ({ ...now, photo: error && { code: error } }));
        }} />
      </div>
      <Field label={t.productName} {...bind('name')} />
      <Field label={t.boxPrice} inputMode="decimal" {...bind('boxPrice')} />
      {typed.boxPrice.trim() !== '' && <Field label={t.piecesPerBox} inputMode="numeric" {...bind('piecesPerBox')} />}
      <Field label={t.piecePrice} inputMode="decimal" {...bind('piecePrice')} />
      <DiscountFields price={bind('discountPrice')} until={bind('discountUntil')} today={today} onRemove={() => {
        setTyped((now) => ({ ...now, discountPrice: '', discountUntil: '' }));
        setErrors((now) => ({ ...now, discountPrice: undefined, discountUntil: undefined }));
      }} />
      <div className="stack tight">
        <Field label={t.codeOptional} autoCapitalize="none" autoCorrect="off" spellCheck={false} end={scanner.button} {...bind('code')} />
        {takenBy && errors.code && <Link className="link" href={`/catalogue/${takenBy}`}>{t.openProduct}</Link>}
        {scanner.refused && <Note code="P30" />}
        {scanner.window}
      </div>
      <TextArea label={t.description} {...bind('description')} />
      <Submit busy={busy} busyText={t.sending}>{t.save}</Submit>
    </form>
  );
}
