import type { MessageKey } from '@farmoish/contracts';

export interface ApiFailure { ok: false; status: number; code: MessageKey; field?: string; retryAfterSec?: number; reason?: 'none' | 'ended' | 'blocked'; params?: Record<string, string>; productId?: string }
export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

/** Calls the API from the browser. Anything that is not the API's own answer is reported as P28. */
export async function callApi<T>(method: string, path: string, body?: object): Promise<ApiResult<T>> {
  // Without internet nothing is sent; the message itself is shown by ui/offline.tsx (AC59).
  if (!navigator.onLine) return { ok: false, status: 0, code: 'P27' };
  try {
    const form = body instanceof FormData;
    const response = await fetch(`/api${path}`, {
      method,
      headers: body && !form ? { 'content-type': 'application/json' } : undefined,
      body: form ? body : body && JSON.stringify(body),
    });
    const text = await response.text();
    if (response.ok) return { ok: true, data: (text ? JSON.parse(text) : {}) as T };
    return { ok: false, status: response.status, ...(JSON.parse(text) as { code: MessageKey }) };
  } catch {
    return { ok: false, status: 0, code: 'P28' };
  }
}
