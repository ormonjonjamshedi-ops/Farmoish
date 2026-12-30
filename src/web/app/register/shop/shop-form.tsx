'use client';

import { TEXT_MAX } from '@farmoish/contracts';
import { useEffect, useState, type FormEvent } from 'react';
import { useLang, useText } from '../../../i18n/context';
import { callApi, type ApiFailure } from '../../../lib/api';
import { DocumentsField, PhotoField } from '../../../ui/file-field';
import { PlaceMap, type Point } from '../../../ui/map';
import { Field, FieldError, Heading, Submit } from '../../../ui/parts';
import { Failure } from '../../../ui/send';
import { useRegistration } from '../form';

export function ShopForm({ onSent, tiles }: { onSent: (refused?: ApiFailure) => boolean; tiles: string }) {
  const t = useText();
  const lang = useLang();
  const [name, setName] = useState('');
  const [documents, setDocuments] = useState<File[]>([]);
  const [photo, setPhoto] = useState<File>();
  const [point, setPoint] = useState<Point>();
  const [address, setAddress] = useState('');
  const { busy, failure, errors, setErrors, submit } = useRegistration(onSent);

  // The phone's place is only a start: a point already set by hand is never replaced (AC61). Refused: Dushanbe stays (AC22).
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(({ coords }) => setPoint((own) => own ?? { lat: coords.latitude, lng: coords.longitude }), () => {}, { timeout: 15_000 });
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const empty = (missing: boolean) => (missing ? 'P10' : undefined);
    submit({
      name: empty(!name.trim()), documents: empty(!documents.length), photo: empty(!photo), location: empty(!point), address: empty(!address.trim()),
    }, () => {
      const form = new FormData();
      for (const [key, value] of Object.entries({ name, address, lat: point!.lat, lng: point!.lng, lang })) form.append(key, String(value));
      for (const file of documents) form.append('documents', file);
      form.append('photo', photo!);
      return callApi('POST', '/register/shop', form);
    });
  }

  return (
    <form className="stack" onSubmit={onSubmit} noValidate>
      <Heading title={t.shopData} />
      <Failure failure={failure} />
      <Field label={t.shopName} value={name} onChange={setName} error={errors.name} maxLength={TEXT_MAX} autoComplete="organization" />
      <DocumentsField value={documents} error={errors.documents} onChange={(files, error) => { setDocuments(files); setErrors((now) => ({ ...now, documents: error })); }} />
      <PhotoField value={photo} error={errors.photo} onChange={(file, error) => { setPhoto(file); setErrors((now) => ({ ...now, photo: error })); }} />
      <div>
        <div className="label">{t.where}</div>
        <PlaceMap tiles={tiles} point={point} onChange={setPoint} bad={Boolean(!point && errors.location)} />
        <FieldError id="location-error" code={point ? undefined : errors.location} />
        <div className="hint">{t.whereHint}</div>
      </div>
      <Field label={t.address} value={address} onChange={setAddress} error={errors.address} maxLength={TEXT_MAX} autoComplete="street-address" />
      <Submit busy={busy} busyText={t.sending}>{t.sendRequest}</Submit>
    </form>
  );
}
