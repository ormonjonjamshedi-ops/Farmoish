import type { ApiFailure } from '../../../lib/api';
import { askApi, refusedTo } from '../../../lib/server-api';

const goTo = (location: string) => new Response(null, { status: 307, headers: { location, 'cache-control': 'no-store' } });

/** A link to a file: the file itself, or a page that says why not (AC56, AC57, AC66). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id);
  const answer = await askApi(`/files/${id}`).catch(() => null);
  if (answer?.ok) {
    const kept = ['content-type', 'content-disposition', 'cache-control', 'x-content-type-options'];
    return new Response(answer.body, { headers: kept.flatMap((name) => (answer.headers.has(name) ? [[name, answer.headers.get(name)!] as [string, string]] : [])) });
  }
  const refusal = (await answer?.json().catch(() => null)) as Partial<ApiFailure> | null;
  return goTo(refusedTo(answer?.status ?? 0, refusal ?? {}) ?? `/failed?file=${id}`);
}
