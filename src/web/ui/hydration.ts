'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

const never = () => () => {};
/** False until the page's scripts work: a form sent earlier would only reload the page. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

/** On a slow phone people type, or the browser fills a field in, before the scripts work. That text is taken over, not lost. */
export function useEarlyText<T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement>(value: string, onChange: (value: string) => void) {
  const input = useRef<T>(null);
  const first = useRef({ value, onChange });
  useEffect(() => {
    const typed = input.current?.value ?? '';
    if (typed !== first.current.value) first.current.onChange(typed);
  }, []);
  return input;
}

/** The same for a file chosen before the scripts work. */
export function useEarlyFiles(onPick: (files: File[]) => void) {
  const input = useRef<HTMLInputElement>(null);
  const first = useRef(onPick);
  useEffect(() => {
    const files = [...(input.current?.files ?? [])];
    if (!files.length) return;
    input.current!.value = '';
    first.current(files);
  }, []);
  return input;
}

/** The same for a choice: the radio button pressed before the scripts work is taken over. */
export function useEarlyChoice<T extends string>(onChange: (value: T) => void) {
  const group = useRef<HTMLFieldSetElement>(null);
  const first = useRef(onChange);
  useEffect(() => {
    const pressed = group.current?.querySelector<HTMLInputElement>('input:checked');
    if (pressed) first.current(pressed.value as T);
  }, []);
  return group;
}
