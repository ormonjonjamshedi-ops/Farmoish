'use client';

import { useEffect, useRef } from 'react';
import { callApi, type ApiResult } from '../lib/api';

let changes = 0;
let last: Promise<unknown> = Promise.resolve();

/** Every request that changes a basket goes through here, so the pages know when what they keep may be old. */
export function changeBasket<T>(method: string, path: string, body?: object): Promise<ApiResult<T>> {
  changes += 1;
  const request = callApi<T>(method, path, body);
  last = Promise.all([last, request]);
  return request;
}

/** Resolves when no change of a basket is on its way any more. */
export async function settled() {
  let at: number;
  do {
    at = changes;
    await last;
    // A field that saves one number after another asks again right after the answer.
    await new Promise((resolve) => setTimeout(resolve, 0));
  } while (at !== changes);
}

/**
 * The browser's way back shows a page as it was kept. When a basket was changed since the site was opened, the page reads
 * its data once more, quietly: a failed read leaves the page as it is. (Next's own refresh would load the whole page
 * anew when the connection drops, and what the shop typed would be gone, AC31.)
 */
export function useBasketNow<T>(path: string, take: (data: T) => void) {
  const taker = useRef(take);
  useEffect(() => { taker.current = take; });
  useEffect(() => {
    if (!changes) return;
    let left = false;
    void (async () => {
      await last;
      const at = changes;
      const now = await callApi<T>('GET', path);
      // A change made meanwhile has brought newer data itself.
      if (now.ok && !left && at === changes) taker.current(now.data);
    })();
    return () => { left = true; };
  }, [path]);
}
