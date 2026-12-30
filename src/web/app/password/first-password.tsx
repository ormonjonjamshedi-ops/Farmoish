'use client';

import { useText } from '../../i18n/context';
import { callApi } from '../../lib/api';
import { PasswordForm } from '../../ui/password-form';

/** The password from the SMS is replaced by an own one before anything else opens (AC42, AC43). */
export function FirstPassword() {
  const t = useText();
  return (
    <PasswordForm title={t.ownPassword} hint={t.ownPasswordHint} onPassword={async (body) => {
      const result = await callApi('POST', '/auth/password', body);
      if (!result.ok) return result;
      window.location.assign('/profile');
    }} />
  );
}
