'use client';

import type { ReactNode } from 'react';
import { useLang, useText } from '../i18n/context';
import { Ribbons, Waves } from './art';
import { Icon } from './icons';
import { LangSwitch } from './lang-switch';
import { Logo } from './parts';

/** The frame of every screen outside an account. `step` marks the place in the registration, `hero` the first page. */
export function AuthShell({ step, wide, hero, children }: { step?: number; wide?: boolean; hero?: boolean; children: ReactNode }) {
  const t = useText();
  const lang = useLang();
  const steps = [t.stepCategory, t.phone, t.code, t.stepData];
  return (
    <div className={hero ? 'auth hero' : 'auth'}>
      <Waves />
      <div className="sheet">
        <div className="side">
          <Ribbons id="r" />
          <div className="side-text">
            {step === undefined ? <p className="slogan">{t.intro}</p> : (
              <>
                <p className="slogan">{t.register}</p>
                <ol className="steps">
                  {steps.map((name, k) => <li key={name} className={k > step ? 'later' : ''} aria-current={k === step ? 'step' : undefined}><span className="dot">{k < step ? <Icon name="check" size={20} /> : k + 1}</span>{name}</li>)}
                </ol>
              </>
            )}
          </div>
        </div>
        <div className="panel">
          <header className="top"><Logo /><LangSwitch lang={lang} /></header>
          <main className={wide ? 'content wide' : 'content'}>
            {step !== undefined && <div className="bar" aria-hidden="true">{steps.map((name, k) => <b key={name} className={k <= step ? 'on' : ''} />)}</div>}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
