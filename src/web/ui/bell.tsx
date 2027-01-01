'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { useText } from '../i18n/context';
import { Icon } from './icons';

export interface AccountNow { unread: number; blockReason: string | null }
const EVERY = 30_000;

// One answer for the whole browser tab: the next page shows the number at once, before it has asked itself.
let now: AccountNow | undefined;
let asked = 0;
const watchers = new Set<() => void>();
const watch = (changed: () => void) => { watchers.add(changed); return () => { watchers.delete(changed); }; };

/**
 * Asks for the number of unread notifications and whether the account is blocked. Nobody pressed anything, so a failure
 * says nothing and the last answer stays: the next question is 30 seconds away.
 */
export async function askNow() {
  const mine = (asked += 1);
  try {
    const response = await fetch('/api/me/state');
    if (!response.ok) return;
    const answer = (await response.json()) as AccountNow;
    if (mine !== asked) return;
    now = answer;
    watchers.forEach((changed) => changed());
  } catch { /* No connection: ui/offline.tsx says so. */ }
}

/** The state of the account while the page is open; not asked for while the tab is hidden (plan D11). */
export function useAccountNow(ask: boolean) {
  const state = useSyncExternalStore(watch, () => now, () => undefined);
  useEffect(() => {
    if (!ask) return;
    const look = () => { if (!document.hidden) void askNow(); };
    look();
    const timer = setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [ask]);
  return ask ? state : undefined;
}

export function Bell({ unread, here }: { unread: number; here: boolean }) {
  const t = useText();
  return (
    <Link className="bell" href="/notices" aria-label={unread ? `${t.notices}: ${unread}` : t.notices} aria-current={here ? 'page' : undefined}>
      <Icon name="bell" size={24} />{unread > 0 && <span className="unread-count">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  );
}
