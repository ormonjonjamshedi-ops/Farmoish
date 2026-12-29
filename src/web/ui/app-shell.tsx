'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLang, useText } from '../i18n/context';
import { callApi } from '../lib/api';
import { Waves } from './art';
import { useReady } from './hydration';
import { Icon, type IconName } from './icons';
import { LangSwitch } from './lang-switch';
import { Logo } from './parts';
import { Failure, useSend } from './send';

type Place = 'requests' | 'new-firm' | 'profile';
interface Props { place: Place; title: string; back?: string; children: ReactNode }

/** The frame of every screen inside an account: a side menu on the computer, a bottom bar on the phone. */
export function AppShell({ place, title, back, children }: Props) {
  const t = useText();
  const lang = useLang();
  const { busy, failure, send } = useSend();
  const ready = useReady();
  const items: [Place, string, IconName, string][] = place === 'profile'
    ? [['profile', '/profile', 'user', t.profile]]
    : [['requests', '/admin/requests', 'list', t.requests], ['new-firm', '/admin/firms/new', 'plus', t.newFirm]];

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
      <header className="app-top"><Logo /><LangSwitch lang={lang} /></header>
      <div className="board">
        <nav className="nav">
          <span className="mark"><Icon name="shop" size={24} /></span>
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
              <LangSwitch lang={lang} />
            </div>
          </div>
          <Failure failure={failure} retry={signOut} />
          {children}
        </main>
      </div>
    </div>
  );
}
