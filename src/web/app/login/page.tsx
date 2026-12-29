import { redirect } from 'next/navigation';
import { askApi, homeOf, type Me } from '../../lib/server-api';
import { AuthShell } from '../../ui/auth-shell';
import { LoginFlow } from './flow';

export default async function Login() {
  // Someone already signed in has nothing to do here. Whatever else the API says, the login screen stays open.
  const answer = await askApi('/me').catch(() => null);
  const me = answer?.ok ? ((await answer.json()) as Me) : null;
  if (me && !me.mustSetPassword) redirect(homeOf(me));
  return <AuthShell><LoginFlow /></AuthShell>;
}
