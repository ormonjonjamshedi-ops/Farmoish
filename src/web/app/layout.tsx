import '@fontsource-variable/onest';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { LangProvider } from '../i18n/context';
import { currentLang } from '../i18n/lang';
import { Offline } from '../ui/offline';
import './globals.css';

export const metadata: Metadata = { title: 'Farmoish' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await currentLang();
  return <html lang={lang}><body><LangProvider lang={lang}><Offline />{children}</LangProvider></body></html>;
}
