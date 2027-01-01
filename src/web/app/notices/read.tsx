'use client';

import { useEffect } from 'react';
import { callApi } from '../../lib/api';
import { askNow } from '../../ui/bell';

/** Opening the list reads it, up to the newest one shown: one that came meanwhile stays unread (plan D12). */
export function MarkRead({ lastId }: { lastId: string }) {
  useEffect(() => { void callApi('POST', '/notices/read', { lastId }).then(askNow); }, [lastId]);
  return null;
}
