import { currentLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { AuthShell } from '../../ui/auth-shell';
import { BigMessage } from '../../ui/parts';

/** A file that could not be opened because of a fault; only links to files come here (AC66). */
export default async function FileFailed({ searchParams }: { searchParams: Promise<{ file?: string }> }) {
  const t = ui[await currentLang()];
  const { file } = await searchParams;
  return (
    <AuthShell>
      <BigMessage code="P28" icon="warn" tone="bad"><a className="button primary" href={`/files/${encodeURIComponent(String(file ?? ''))}`}>{t.retry}</a></BigMessage>
    </AuthShell>
  );
}
