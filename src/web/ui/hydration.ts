'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

const never = () => () => {};
/** False until the page's scripts work: a form sent earlier would only reload the page. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

/** On a slow phone people type, or the browser fills a field in, before the scripts work. That text is taken over, not lost. */
export function useEarlyText(value: string, onChange: (value: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const first = useRef({ value, onChange });
  useEffect(() => {
    const typed = input.current?.value ?? '';
    if (typed !== first.current.value) first.current.onChange(typed);
  }, []);
  return input;
}
