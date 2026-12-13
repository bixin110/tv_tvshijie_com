import { NextResponse } from 'next/server';
import { fetchUpstream, getCache, setCache } from '@/lib/fetch-utils';
import { guardRequest } from '@/lib/api-guard';
import { fetchDoubanRecommend } from '@/lib/douban';

export const runtime = 'nodejs';

/** 豆瓣推荐：服务端直连 + 缓存，替代旧版浏览器经公共 CORS 代理的方案 */
export async function GET(req: Request) {
  const guarded = guardRequest(req);
  if (guarded) return guarded;

  const url = new URL(req.url);
  const subject = url.searchParams.get('subject');
  if (subject !== null) {
    if (!/^\d{1,12}$/.test(subject)) return new Response(null, { status: 400 });
    const key = 'intro:' + subject;
    let intro = getCache<string>(key);
    if (intro === undefined) {
      try {
        const res = await fetchUpstream('https://movie.douban.com/j/subject_abstract?subject_id=' + subject, {
          timeoutMs: 3200, signal: req.signal, headers: { Referer: 'https://movie.douban.com/', 'User-Agent': 'Mozilla/5.0' },
        });
        if (!res.ok) throw new Error();
        const data = (await res.json()).subject;
        const text = (v: unknown) => typeof v === 'string' ? v.trim().slice(0, 120) : '';
        const list = (v: unknown) => Array.isArray(v) ? v.slice(0, 3).map(text).filter(Boolean).join('、') : text(v);
        const actors = list(data?.actors);
        intro = [text(data?.release_year), list(data?.region), list(data?.types), text(data?.duration), list(data?.directors) && '导演 ' + list(data.directors), actors && '主演 ' + actors, text(data?.summary)].filter(Boolean).join(' · ');
      } catch { intro = ''; }
      setCache(key, intro, intro ? 3600000 : 300000);
    }
    return NextResponse.json({ intro }, { headers: { 'Cache-Control': 'private, max-age=600' } });
  }
  const type = url.searchParams.get('type') === 'tv' ? 'tv' : 'movie';
  const tag = (url.searchParams.get('tag') || '热门').slice(0, 20);
  const pageStart = Math.max(0, parseInt(url.searchParams.get('pageStart') || '0', 10) || 0);
  const pageSize = Math.min(50, Math.max(1, parseInt(url.searchParams.get('pageSize') || '25', 10) || 25));

  try {
    const items = await fetchDoubanRecommend(type, tag, pageStart, pageSize);
    return NextResponse.json({ items }, { headers: { 'Cache-Control': items.length ? 'private, max-age=300' : 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '豆瓣推荐获取失败' },
      { status: 502 }
    );
  }
}
