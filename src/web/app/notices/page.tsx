import { noticeText, type Lang, type Notice } from '@farmoish/contracts';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { showDate, showDay } from '../../lib/format';
import { currentAccount, homeOf, readApi } from '../../lib/server-api';
import { AppShell } from '../../ui/app-shell';
import { Icon } from '../../ui/icons';
import { Message } from '../../ui/parts';
import { MarkRead } from './read';

const textOf = ({ code, number, name, day, reason }: Notice, lang: Lang) =>
  noticeText(code, lang, { number: String(number), name, ...(day && { day: showDay(day, lang) }), ...(reason && { reason }) });

/** What happened to the person's orders, newest first (004-AC45 … AC47). */
export default async function Notices() {
  const me = await currentAccount();
  if (me.role === 'admin') redirect(homeOf(me));
  const lang = await currentLang();
  const t = ui[lang];
  const { items } = await readApi<{ items: Notice[] }>('/notices');
  return (
    <AppShell place="notices" title={t.notices} role={me.role}>
      {items.length === 0
        ? <div className="empty"><span className="tile info"><Icon name="bell" /></span><Message code="P14" /></div>
        : (
          <ul className="notices">
            {items.map((notice) => (
              <li className={notice.read ? 'notice' : 'notice unread'} key={notice.id}>
                <Link className="text" href={`/orders/${notice.orderId}`}>{textOf(notice, lang)}</Link>
                <div className="row between"><time className="muted">{showDate(notice.createdAt, lang)}</time>{!notice.read && <span className="tag info">{t.unread}</span>}</div>
              </li>
            ))}
          </ul>
        )}
      {items[0] && !items[0].read && <MarkRead lastId={items[0].id} />}
    </AppShell>
  );
}
