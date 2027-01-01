'use client';

import type { MessageKey } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { callApi } from '../../../lib/api';
import { useSend } from '../../../ui/send';

/** One action on an order. It names the version on the screen; afterwards the page shows the order as it is now (004-AC39). */
export function useAct(side: 'shop' | 'firm', order: { id: string; version: number }) {
  const router = useRouter();
  const [showing, show] = useTransition();
  const [wrong, setWrong] = useState<{ code: MessageKey; values?: Record<string, string> }>();
  const { busy, failure, setFailure, send } = useSend();

  const open = (query: string) => show(() => {
    router.replace(`/orders/${order.id}${query}`);
    router.refresh();
  });
  const act = (action: string, body: object = {}) => {
    setWrong(undefined);
    void send(async () => {
      const result = await callApi('POST', `/${side}/orders/${order.id}/${action}`, { version: order.version, ...body });
      if (result.ok) return open('');
      if (result.code === 'P52') return open('?moved=1');
      if (!result.field) return result;
      setWrong({ code: result.code, values: result.params });
    });
  };
  return { busy: busy || showing, failure, setFailure, wrong, setWrong, act };
}
