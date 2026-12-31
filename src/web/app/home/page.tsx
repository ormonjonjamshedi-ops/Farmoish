import { redirect } from 'next/navigation';
import { currentAccount, homeOf } from '../../lib/server-api';

/** Where a person goes after signing in: each role to its own first page (003 plan D11). */
export default async function Home() {
  redirect(homeOf(await currentAccount()));
}
