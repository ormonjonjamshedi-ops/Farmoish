import { formatMessage } from '@farmoish/contracts';
import Link from 'next/link';
import { currentLang } from '../../../i18n/lang';
import { ui } from '../../../i18n/ui';
import { showDate, showPhone } from '../../../lib/format';
import { listOf, STATUSES, type RequestRow } from '../../../lib/requests';
import { readApi } from '../../../lib/server-api';
import { AppShell } from '../../../ui/app-shell';
import { Icon } from '../../../ui/icons';
import { RoleTag } from '../../../ui/parts';
import { MessageState } from './message-state';

const icons = { pending: 'clock', approved: 'check', rejected: 'close', blocked: 'lock' } as const;

/** Four lists behind four cards: waiting (oldest first), approved, rejected and blocked (newest answer first). */
export default async function Requests({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const lang = await currentLang();
  const t = ui[lang];
  const asked = (await searchParams).status;
  const status = STATUSES.find((s) => s === asked) ?? 'pending';
  const lists = await Promise.all(STATUSES.map(async (s) => (await readApi<{ items: RequestRow[] }>(`/admin/accounts?status=${s}`)).items));
  const rows = lists[STATUSES.indexOf(status)]!;
  const heads = {
    pending: [t.category, t.name, t.number, t.sentAt, ''],
    approved: [t.category, t.name, t.number, t.date, t.size, 'SMS'],
    rejected: [t.category, t.name, t.number, t.date, t.reason, 'SMS'],
    blocked: [t.category, t.name, t.number, t.reason, ''],
  }[status];

  return (
    <AppShell place="requests" title={t.requests}>
      <div className="statuses">
        {STATUSES.map((s, k) => (
          <Link key={s} className={`status ${s}`} href={listOf(s)} aria-current={s === status ? 'page' : undefined}>
            <span className="name">{t[s]}</span><span className="count">{lists[k]!.length}<Icon name={icons[s]} size={24} /></span>
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="empty"><span className="tile info"><Icon name="list" /></span>{formatMessage('P14', lang)}</div>
      ) : (
        <div className={`requests ${status}`}>
          <div className="heads" aria-hidden="true">{heads.map((head, k) => <span key={k}>{head}</span>)}</div>
          {rows.map((row) => (
            <article className="request" key={row.id}>
              <span className="who"><RoleTag role={row.role} /></span>
              <Link className="title" href={`/admin/requests/${row.id}`}>{row.name}</Link>
              <span className="muted">{showPhone(row.phone)}</span>
              {status !== 'blocked' && <time className="muted when">{showDate(row.decidedAt ?? row.submittedAt, lang)}</time>}
              {status === 'blocked' && <span className="full">{row.blockReason}</span>}
              {(status === 'pending' || status === 'blocked') && <span className="open"><Icon name="next" size={20} /></span>}
              {status === 'approved' && <span className="size">{row.size && t[row.size]}</span>}
              {status === 'rejected' && <span className="full">{row.rejectReason}</span>}
              {(status === 'approved' || status === 'rejected') && <MessageState id={row.id} smsFailed={row.smsFailed} canResend={row.canResend} />}
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
