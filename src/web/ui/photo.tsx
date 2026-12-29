'use client';

import { useEffect, useRef, useState } from 'react';
import { useText } from '../i18n/context';
import { Message } from './parts';

/** The shop's photo from the server. When it does not load, P28 with «Аз нав» stands in its place (AC66). */
export function Photo({ id }: { id: string }) {
  const t = useText();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  // It may have failed before the page's scripts worked.
  useEffect(() => { if (image.current?.complete && !image.current.naturalWidth) setFailed(true); }, []);

  if (failed) {
    return (
      <div className="picture broken" role="alert">
        <span><Message code="P28" /></span>
        <button type="button" className="button plain" onClick={() => { setAttempt(attempt + 1); setFailed(false); }}>{t.retry}</button>
      </div>
    );
  }
  return <a href={`/files/${id}`} target="_blank"><img ref={image} className="picture" src={`/api/files/${id}?${attempt}`} alt={t.photo} onError={() => setFailed(true)} /></a>;
}
