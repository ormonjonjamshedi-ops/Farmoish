'use client';

import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { useLang, useText } from '../i18n/context';
import { callApi } from '../lib/api';
import { Waves } from './art';
import { Bell, useAccountNow } from './bell';
import { useReady } from './hydration';
import { Icon, type IconName } from './icons';
import { LangSwitch } from './lang-switch';
import { Logo, Mark, Note } from './parts';
import { Failure, useSend } from './send';

type Place = 'requests' | 'new-firm' | 'catalogue' | 'profile' | 'firms' | 'basket' | 'orders' | 'notices' | 'blocked';
/** `role` gives a page both kinds of account have its menu; every other page says by `place` whose it is. */
interface Props { place: Place; title: string; back?: string; role?: 'firm' | 'shop'; children: ReactNode }

/** Whose pages this browser tab shows: the waiting screen of the profile cannot ask, it takes the last answer. */
export const seen: { role?: 'firm' | 'shop' } = {};

/** The frame of every screen inside an account: a side menu on the computer, a bottom bar on the phone. */
export function AppShell({ place, title, back, role, children }: Props) {
  const t = useText();
  const lang = useLang();
  const { busy, failure, send } = useSend();
  const ready = useReady();
  const orders: [Place, string, IconName, string] = ['orders', '/orders', 'list', t.orders];
  const profile: [Place, string, IconName, string] = ['profile', '/profile', 'user', t.profile];
  const own: [Place, string, IconName, string][] = [orders, ['catalogue', '/catalogue', 'box', t.catalogue], profile];
  const shop: [Place, string, IconName, string][] = [['firms', '/firms', 'firm', t.firms], ['basket', '/basket', 'cart', t.basket], orders, profile];
  const admin = place === 'requests' || place === 'new-firm';
  const now = useAccountNow(!admin);
  const bell = !admin && <Bell unread={now?.unread ?? 0} here={place === 'notices'} />;
  const items: [Place, string, IconName, string][] = admin
    ? [['requests', '/admin/requests', 'list', t.requests], ['new-firm', '/admin/firms/new', 'plus', t.newFirm]]
    : role === 'shop' || place === 'firms' || place === 'basket' ? shop : role === 'firm' || place === 'catalogue' ? own : [profile];

  const forShop = items === shop;
  const forFirm = items === own;
  useEffect(() => { if (forShop || forFirm) seen.role = forShop ? 'shop' : 'firm'; }, [forShop, forFirm]);

  const signOut = () => send(async () => {
    const result = await callApi('POST', '/auth/logout');
    // An ended session is signed out already.
    if (!result.ok && result.status !== 401) return result;
    // A full load, so nothing of the account stays in the page's memory.
    window.location.assign('/login');
  });

  return (
    <div className="app">
      <Waves />
      <header className="app-top"><Logo /><div className="row">{bell}<LangSwitch lang={lang} /></div></header>
      <div className="board">
        <nav className="nav">
          <Mark />
          {items.map(([key, href, icon, text]) => (
            <Link key={key} href={href} aria-current={key === place ? 'page' : undefined}><span className="spot"><Icon name={icon} /></span>{text}</Link>
          ))}
          <button type="button" onClick={signOut} disabled={busy || !ready}><span className="spot"><Icon name="out" /></span>{t.signOut}</button>
        </nav>
        <main className="body">
          <div className="row between">
            <div className="row grow">
              {back && <Link className="round" href={back} aria-label={t.back}><Icon name="back" size={26} /></Link>}
              <h1>{title}</h1>
            </div>
            <div className="row wide-only">
              {place === 'requests' && !back && <Link className="button dark" href="/admin/firms/new"><Icon name="plus" size={20} />{t.addFirm}</Link>}
              {bell}
              <LangSwitch lang={lang} />
            </div>
          </div>
          <Failure failure={failure} retry={signOut} />
          {now?.blockReason && place !== 'blocked' && <div className="no-print"><Note code="P58" icon="lock" values={{ reason: now.blockReason }} /></div>}
          {children}
        </main>
      </div>
    </div>
  );
}
