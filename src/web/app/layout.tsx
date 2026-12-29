import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { currentLang } from '../i18n/lang';
import { ui } from '../i18n/ui';
import { LangSwitch } from '../ui/lang-switch';
import './globals.css';

export const metadata: Metadata = { title: 'Farmoish' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await currentLang();
  return (
    <html lang={lang}>
      <body>
        <header>
          <strong>{ui[lang].appName}</strong>
          <LangSwitch lang={lang} />
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
