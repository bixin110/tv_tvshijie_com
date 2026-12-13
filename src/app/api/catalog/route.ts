import { guardRequest } from '@/lib/api-guard';
import { fetchUpstream, getCache, setCache } from '@/lib/fetch-utils';
import { cmsRequestHeaders, filterAdultResults, parseSearchList } from '@/lib/cms-parser';

export async function POST(req: Request) {
  const denied = guardRequest(req);
  if (denied) return denied;
  const { url, page, filter, categories, typeId } = await req.json().catch(() => null) ?? {};
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || !Number.isInteger(page) || page < 1 || page > 10000) {
    return new Response(null, { status: 400 });
  }
  try {
    const target = new URL(url);
    target.searchParams.set('ac', categories ? 'list' : 'videolist');
    if (!categories && typeof typeId === 'string' && /^[1-9]\d{0,7}$/.test(typeId)) target.searchParams.set('t', typeId);
    target.searchParams.set('pg', String(page));
    const cacheKey = `catalog:${JSON.stringify([target.href, Boolean(categories), filter !== false])}`;
    const cached = getCache<object>(cacheKey);
    const headers = { 'Cache-Control': 'private, no-store' };
    if (cached) return Response.json(cached, { headers });
    const response = await fetchUpstream(target.href, { headers: cmsRequestHeaders(), signal: req.signal });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (categories) {
      const types: Record<string, string> = {};
      for (const c of Array.isArray(data.class) ? data.class : []) {
        const name = String(c?.type_name ?? '').trim();
        if (/^(电影|电影片|电视剧|连续剧|动漫|动漫片|综艺|综艺片|纪录片)$/.test(name) && /^[1-9]\d{0,7}$/.test(c.type_id)) {
          types[name] = String(c.type_id);
        }
      }
      setCache(cacheKey, types, 60_000);
      return Response.json(types, { headers });
    }
    if (!Array.isArray(data.list)) throw new Error();
    const rows = parseSearchList(data, { key: '', name: '', url }).map((item, i) => {
      const row = data.list[i];
      return { ...item, area: String(row.vod_area || row.area || row.vod_region || ''),
        year: String(row.vod_year || row.year || row.vod_pubdate || ''), genre: String(row.vod_class || row.genre || ''),
        cast: [row.vod_actor || row.actor, row.vod_director || row.director].filter(Boolean).join(',') };
    });
    const result = { rows: filterAdultResults(rows, filter !== false), more: rows.length > 0 && page < Number(data.pagecount) };
    setCache(cacheKey, result, 20_000);
    return Response.json(result, { headers });
  } catch {
    return new Response(null, { status: 502 });
  }
}
