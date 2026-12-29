'use client';

import { useState } from 'react';
import { useText } from '../../../../i18n/context';
import type { RequestDetails } from '../../../../lib/requests';
import { SizeChoice, type Size } from '../../../../ui/size-choice';

export function Answer({ request }: { request: RequestDetails }) {
  const t = useText();
  const [size, setSize] = useState<Size>();
  if (request.status !== 'pending') return null;
  return <section className="card"><h2>{t.answer}</h2>{request.role === 'firm' && <SizeChoice value={size} onChange={setSize} />}</section>;
}
