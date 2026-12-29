'use client';

import type { MessageKey } from '@farmoish/contracts';
import { useState } from 'react';
import type { ApiFailure, ApiResult } from '../../lib/api';
import { useSend } from '../../ui/send';

export type FieldErrors = Partial<Record<string, MessageKey>>;

/**
 * What the firm's and the shop's form share: every field with a mistake is marked at once and nothing is sent (AC19);
 * a fault keeps everything typed and shows P13 (AC23). `onSent` answers true when it has left the form.
 */
export function useRegistration(onSent: (refused?: ApiFailure) => boolean) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const { busy, failure, setFailure, send } = useSend();

  function submit(found: FieldErrors, request: () => Promise<ApiResult<unknown>>) {
    setErrors(found);
    setFailure(undefined);
    if (Object.values(found).some(Boolean)) return;
    void send(async () => {
      const result = await request();
      if (result.ok) return void onSent();
      if (onSent(result) || result.code === 'P27') return;
      if (result.field && result.code !== 'P28') return setErrors({ [result.field]: result.code });
      return { ...result, code: 'P13' };
    });
  }
  return { busy, failure, errors, setErrors, submit };
}
