'use client';

import { useEffect, useRef, useState } from 'react';
import { useText } from '../i18n/context';
import { useReady } from './hydration';
import { Icon } from './icons';

/** The camera window. It is on the screen only while the camera is on: whatever takes it away switches the camera off (AC7). */
function Scanner({ onRead, onRefused, onClose }: { onRead: (code: string) => void; onRefused: () => void; onClose: () => void }) {
  const t = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const tell = useRef({ onRead, onRefused });
  useEffect(() => { tell.current = { onRead, onRefused }; });

  useEffect(() => {
    let over = false;
    let stream: MediaStream | undefined;
    const stop = () => { over = true; stream?.getTracks().forEach((track) => track.stop()); };

    async function run() {
      // The reader is about 1 MB: it is fetched only here, while the person answers about the camera.
      const loading = import('./read-code').then(async (reader) => { await reader.loadReader(); return reader; });
      loading.catch(() => {});
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (over) return stop();
      const film = video.current!;
      film.srcObject = stream;
      await film.play();
      const { readCode } = await loading;
      const canvas = document.createElement('canvas');
      const brush = canvas.getContext('2d', { willReadFrequently: true })!;
      while (!over) {
        if (film.videoWidth > 0) {
          canvas.width = film.videoWidth;
          canvas.height = film.videoHeight;
          brush.drawImage(film, 0, 0);
          const code = await readCode(brush.getImageData(0, 0, canvas.width, canvas.height));
          if (over) return;
          if (code) { stop(); return tell.current.onRead(code); }
        }
        await new Promise((next) => setTimeout(next, 100));
      }
    }

    dialog.current!.showModal();
    run().catch(() => {
      if (over) return;
      stop();
      tell.current.onRefused();
    });
    return stop;
  }, []);

  return (
    <dialog ref={dialog} className="scanner" aria-label={t.scan} onClose={onClose}>
      <video ref={video} muted playsInline />
      <p>{t.scanHint}</p>
      <button type="button" className="button plain" onClick={onClose}>{t.close}</button>
    </dialog>
  );
}

/** The button that opens the camera, its window, and whether the camera could not be opened (П-30). */
export function useScanner(onRead: (code: string) => void) {
  const t = useText();
  const ready = useReady();
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState(false);
  return {
    refused,
    button: <button type="button" className="eye" aria-label={t.scan} disabled={!ready} onClick={() => { setRefused(false); setOpen(true); }}><Icon name="scan" /></button>,
    window: open && <Scanner onClose={() => setOpen(false)} onRefused={() => { setOpen(false); setRefused(true); }} onRead={(code) => { setOpen(false); onRead(code); }} />,
  };
}
