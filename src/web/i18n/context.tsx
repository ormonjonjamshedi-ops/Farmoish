'use client';

import type { Lang } from '@farmoish/contracts';
import { createContext, useContext, type ReactNode } from 'react';
import { ui } from './ui';

const LangContext = createContext<Lang>('tg');

export const LangProvider = ({ lang, children }: { lang: Lang; children: ReactNode }) => <LangContext value={lang}>{children}</LangContext>;
export const useLang = () => useContext(LangContext);
export const useText = () => ui[useLang()];
