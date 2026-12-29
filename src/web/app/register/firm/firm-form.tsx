'use client';

import { useText } from '../../../i18n/context';
import type { ApiFailure } from '../../../lib/api';
import { Heading } from '../../../ui/parts';

export function FirmForm({ onSent }: { onSent: (refused?: ApiFailure) => boolean }) {
  void onSent;
  return <Heading title={useText().firmData} />;
}
