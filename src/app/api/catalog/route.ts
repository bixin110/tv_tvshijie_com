import { guardRequest } from '@/lib/api-guard';
import { fetchUpstream } from '@/lib/fetch-utils';
import { cmsRequestHeaders, filterAdultResults, parseSearchList } from '@/lib/cms-parser';

export async function POST(req: Request) {
  const denied = guardRequest(req);
  if (denied) return denied;
  const { url, page, filter } = await req.json().catch(() => null) ?? {};
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || !Number.isInteger(page) || page < 1 || page > 10000) {
    return new Response(null, { status: 400 });
  }
  try {
    const target = new URL(url);
    target.searchParams.set('ac', 'videolist');
    target.searchParams.set('pg', String(page));
    const response = await fetchUpstream(target.href, { headers: cmsRequestHeaders(), signal: req.signal });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!Array.isArray(data.list)) throw new Error();
    const rows = parseSearchList(data, { key: '', name: '', url }).map((item, i) => {
      const row = data.list[i];
      return { ...item, year: String(row.vod_year ?? ''), genre: String(row.vod_class || ''),
        cast: [row.vod_actor, row.vod_director].filter(Boolean).join(',') };
    });
    return Response.json({ rows: filterAdultResults(rows, filter !== false), more: rows.length > 0 && page < Number(data.pagecount) });
  } catch {
    return new Response(null, { status: 502 });
  }
}
