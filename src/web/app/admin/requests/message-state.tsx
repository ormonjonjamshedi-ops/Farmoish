'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useText } from '../../../i18n/context';
import { callApi } from '../../../lib/api';
import { Icon } from '../../../ui/icons';
import { Message, Submit } from '../../../ui/parts';
import { Failure, useSend } from '../../../ui/send';

/** Whether the SMS about the answer went out, and «Дубора фиристодан» while it may be sent again (AC39–AC41, AC63, AC64). */
export function MessageState({ id, smsFailed, canResend }: { id: string; smsFailed: boolean; canResend: boolean }) {
  const t = useText();
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const { busy, failure, send } = useSend();

  const resend = () => send(async () => {
    setSent(false);
    const result = await callApi<{ smsFailed: boolean }>('POST', `/admin/accounts/${id}/resend`);
    // The row is read again either way: the user may have set an own password in the meantime (AC64).
    router.refresh();
    if (!result.ok) return result;
    setSent(!result.data.smsFailed);
  });

  return (
    <div className="actions">
      {smsFailed && !sent && <span className="tag bad"><Icon name="warn" size={16} /><Message code="P21" /></span>}
      {sent && <span className="tag good" role="status"><Icon name="check" size={16} />{t.sentAt}</span>}
      <Failure failure={failure} retry={resend} />
      {canResend && <Submit type="button" kind="plain small" busy={busy} busyText={t.sending} onClick={resend}>{t.resend}</Submit>}
    </div>
  );
}
