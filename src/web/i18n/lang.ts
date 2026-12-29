import type { Lang } from '@farmoish/contracts';
import { cookies, headers } from 'next/headers';

export const LANG_COOKIE = 'lang';

/** The chosen language; before a choice, Russian for a Russian browser and Tajik for any other (AC1, AC2). */
export async function currentLang(): Promise<Lang> {
  const chosen = (await cookies()).get(LANG_COOKIE)?.value;
  if (chosen === 'tg' || chosen === 'ru') return chosen;
  const preferred = (await headers()).get('accept-language')?.split(',')[0]?.trim().toLowerCase() ?? '';
  return preferred === 'ru' || preferred.startsWith('ru-') ? 'ru' : 'tg';
}
