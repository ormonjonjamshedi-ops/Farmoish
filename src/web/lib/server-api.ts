import 'server-only';
import type { ContactApp, MessageKey } from '@farmoish/contracts';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ApiFailure } from './api';

const API_URL = process.env.API_URL ?? 'http://127.0.0.1:3001';

export interface FileView { id: string; mime: string; name: string }
export interface Me {
  role: 'firm' | 'shop' | 'admin'; name: string; phone: string; mustSetPassword: boolean;
  address?: string; lat?: number; lng?: number; documents?: FileView[]; photo?: FileView | null; logo?: { id: string } | null;
  payment?: { card: string | null; app: ContactApp | null; phone: string | null };
  blockReason?: string;
}

/** Asks the API as the person who opened the page. */
export const askApi = async (path: string) =>
  fetch(`${API_URL}/api${path}`, { headers: { cookie: (await headers()).get('cookie') ?? '' }, cache: 'no-store' });

/** Where a refused person belongs: an ended session signs in again (AC52, AC53), a blocked one sees why (004-AC52), anyone else has no access (AC56, AC57). */
export const refusedTo = (status: number, refusal: Partial<ApiFailure>) =>
  status === 401 && refusal.reason === 'ended' ? '/login' : status === 403 && refusal.reason === 'blocked' ? '/blocked' : status === 401 || status === 403 ? '/no-access' : null;

/** The data of a page. A refusal opens the page it belongs to, a failure opens error.tsx. */
export async function readApi<T>(path: string): Promise<T> {
  const response = await askApi(path);
  if (response.ok) return (await response.json()) as T;
  const to = refusedTo(response.status, (await response.json().catch(() => ({}))) as Partial<ApiFailure>);
  if (to) redirect(to);
  throw new Error(`API answered ${response.status}`);
}

/** A page of something that may be gone: its P31 or P40 comes back instead of the data. `status` is the answer that means it. */
export async function readFound<T>(path: string, status = 404): Promise<{ data: T; missing?: undefined } | { data?: undefined; missing: MessageKey }> {
  const response = await askApi(path);
  if (response.ok) return { data: (await response.json()) as T };
  const refusal = (await response.json().catch(() => ({}))) as Partial<ApiFailure>;
  if (response.status === status && refusal.code) return { missing: refusal.code };
  const to = refusedTo(response.status, refusal);
  if (to) redirect(to);
  throw new Error(`API answered ${response.status}`);
}

/** The signed-in person, who has already chosen an own password (AC42). */
export async function currentAccount(): Promise<Me> {
  const me = await readApi<Me>('/me');
  if (me.mustSetPassword) redirect('/password');
  return me;
}

export async function requireAdmin() {
  if ((await currentAccount()).role !== 'admin') redirect('/no-access');
}

export async function requireFirm() {
  const me = await currentAccount();
  if (me.role !== 'firm') redirect('/no-access');
  if (me.blockReason) redirect('/blocked');
  return me;
}

export async function requireShop() {
  const me = await currentAccount();
  if (me.role !== 'shop') redirect('/no-access');
  if (me.blockReason) redirect('/blocked');
}

/** The first page of each role (003 plan D11); a blocked shop has its orders left (004-AC52). */
export const homeOf = (me: Me) => ({ admin: '/admin/requests', shop: me.blockReason ? '/orders' : '/firms', firm: '/profile' })[me.role];
