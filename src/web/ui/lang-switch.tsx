'use client';

import type { Lang } from '@farmoish/contracts';
import { useRouter } from 'next/navigation';

const names: Record<Lang, string> = { tg: 'Тоҷикӣ', ru: 'Русский' };

export function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();

  function choose(next: Lang) {
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    // Kept with the account too, when someone is signed in; a visitor's 401 changes nothing.
    void fetch('/api/me/lang', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: next }) }).catch(() => {});
    router.refresh();
  }

  return (
    <div className="lang">
      {(['tg', 'ru'] as const).map((code) => (
        <button key={code} type="button" aria-pressed={code === lang} onClick={() => choose(code)}>
          {names[code]}
        </button>
      ))}
    </div>
  );
}
