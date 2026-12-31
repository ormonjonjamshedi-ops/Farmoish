'use client';

import type { MessageKey } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useText } from '../../i18n/context';
import { callApi } from '../../lib/api';
import { PhotoField } from '../../ui/file-field';
import { Icon } from '../../ui/icons';
import { Failure, useSend } from '../../ui/send';

/** The firm's logo. A chosen file is sent at once; until it is kept, the earlier logo stays on the screen (AC28, AC29). */
export function LogoCard({ logo }: { logo?: { id: string } | null }) {
  const t = useText();
  const router = useRouter();
  const [error, setError] = useState<MessageKey>();
  const [file, setFile] = useState<File>();
  const [refreshing, startRefresh] = useTransition();
  const { busy, failure, setFailure, send } = useSend();

  const keep = (chosen: File) => send(async () => {
    const body = new FormData();
    body.append('logo', chosen);
    const result = await callApi('PUT', '/me/logo', body);
    if (result.ok) return startRefresh(() => router.refresh());
    if (result.field !== 'logo') return result;
    setError(result.code);
  });

  return (
    <section className="card logo-card">
      <PhotoField label={t.logo} value={undefined} current={logo ? `/api/files/${logo.id}` : undefined} error={error} disabled={busy || refreshing} onChange={(chosen, wrong) => {
        setFailure(undefined);
        setError(wrong);
        setFile(chosen);
        if (chosen) void keep(chosen);
      }} />
      {(busy || refreshing) && <p className="muted busy" role="status"><Icon name="spin" size={20} />{t.wait}</p>}
      <Failure failure={failure} retry={() => file && void keep(file)} />
    </section>
  );
}
