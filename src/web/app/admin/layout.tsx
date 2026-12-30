import type { ReactNode } from 'react';
import { requireAdmin } from '../../lib/server-api';

/** Nobody but the admin sees a page below /admin. The API checks every request again by itself. */
export default async function AdminOnly({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
