import { redirect } from 'next/navigation';
import { homeOf, readApi, type Me } from '../../lib/server-api';
import { AuthShell } from '../../ui/auth-shell';
import { FirstPassword } from './first-password';

export default async function Password() {
  const me = await readApi<Me>('/me');
  if (!me.mustSetPassword) redirect(homeOf(me));
  return <AuthShell><FirstPassword /></AuthShell>;
}
