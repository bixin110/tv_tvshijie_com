'use client';
import { isAdultMedia } from '@/lib/adult-filter';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client-api';
import { useAppStore } from '@/lib/store';
import { DoubanCard } from './video-card';

import type { Entry } from '@/lib/catalog';
import type { SourceConfig } from '@/lib/types';

export default function VideoShelf({ title = '', related }: {
  title?: string;
  related?: { source: SourceConfig; typeId: string; vodId: string };
}) {
  const similar = Boolean(related);
  const router = useRouter();
  const yellowFilter = useAppStore(s => s.yellowFilter);
  const doubanEnabled = useAppStore(s => s.doubanEnabled);
  const enabled = similar || doubanEnabled;
  const ref = useRef<HTMLElement>(null);
  const [cols, setCols] = useState(2);
  const [rows, setRows] = useState(2);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const columns = Math.max(1, Math.min(18, Math.floor((width + 10) / (width < 480 ? 116 : 144))));
      setMobile(!desktop.matches);
      setCols(similar && !desktop.matches ? 3 : columns);
      const cardHeight = ((width + 10) / columns - 10) * 1.5 + 44;
      setRows(similar && desktop.matches ? Math.max(1, Math.round((entry.contentRect.height - 26) / cardHeight)) : 2);
    });
    const desktop = window.matchMedia('(min-width: 1024px)');
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [enabled, similar]);
  const query = useQuery({
    queryKey: related
      ? ['related-catalog', related.source.url, related.typeId, related.vodId, yellowFilter]
      : ['video-shelf', 'movie', '豆瓣高分'],
    queryFn: async ({ signal }) => {
      if (!related) return api.douban('movie', '豆瓣高分', 0, 40, signal);
      const readPage = async (page: number) => {
        const res = await fetch('/api/catalog', {
          method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: related.source.url, page, typeId: related.typeId, filter: yellowFilter }),
        });
        if (!res.ok) throw new Error();
        return res.json() as Promise<{ rows: Entry[]; more: boolean }>;
      };
      const first = await readPage(1);
      const second = first.more ? await readPage(2).catch(() => null) : null;
      const candidates = [...first.rows, ...(second?.rows ?? [])].filter(row =>
        row.catalogTypeId === related.typeId && row.vodId && row.vodId !== related.vodId
      );
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      return { items: candidates.map(row => ({ id: row.vodId, title: row.name, cover: row.pic || '' })) };
    },
    staleTime: 300000, retry: false, enabled,
  });

  const normalize = (v: string) => v.replace(/[\s·：:！!，,。]/g, '').toLowerCase();
  const current = normalize(title);
  const seen = new Set([current]);
  const primary = (query.data?.items ?? []).filter(item => {
    const key = normalize(item.title);
    if (!key || seen.has(key) || (yellowFilter && isAdultMedia(item))) return false;
    seen.add(key);
    return true;
  });
  const extra = useQuery({
    queryKey: ['video-shelf', 'movie', '热门', 0],
    queryFn: ({signal}) => api.douban('movie', '热门', 0, 40, signal),
    enabled: !similar && enabled && query.isSuccess && primary.length < cols * rows,
    staleTime: 300000, retry: false,
  });
  if (!enabled) return null;
  const items = primary.concat((extra.data?.items ?? []).filter(item => {
    const key = normalize(item.title);
    if (!key || seen.has(key) || (yellowFilter && isAdultMedia(item))) return false;
    seen.add(key);
    return true;
  }));
  const fitted = Math.min(cols, Math.max(1, Math.floor(items.length / rows)));
  const count = fitted * rows;
  const open = (id: string, name: string) => {
    if (!related) {
      router.push('/?s=' + encodeURIComponent(name));
      return;
    }
    const { source } = related;
    const params = new URLSearchParams({ source: source.key, sourceUrl: source.url, sourceName: source.name, id, title: name });
    if (source.detail) params.set('detail', source.detail);
    router.push('/watch?' + params);
  };
  return (
    <section ref={ref} className={similar ? 'mt-5 min-w-0 lg:flex lg:flex-col lg:grow lg:min-h-[220px] lg:[contain:size]' : 'mt-5 min-w-0'} aria-label={similar ? '相似视频' : '推荐视频'}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{similar ? '相似视频' : '推荐视频'}</h2>
        {related && <Link className="ml-auto shrink-0 inline-flex min-h-10 items-center text-sm text-accent" href={{
          pathname: '/',
          query: { channel: '按片源', catalogSource: related.source.key, catalogTypeId: related.typeId },
        }}>更多</Link>}
      </div>
      {query.isError ? <button className="text-sm text-muted" onClick={() => void query.refetch()}>推荐加载失败，点击重试</button> :
        !items.length && !query.isLoading && !extra.isFetching ? <p className="text-sm text-muted">暂无推荐</p> :
        <div className={similar ? 'grid gap-2.5 lg:flex-1 lg:min-h-0 lg:auto-rows-fr sidebar-posters grid-cols-3 lg:[grid-template-columns:var(--shelf-columns)]' : 'grid gap-2.5'} style={{ [similar ? '--shelf-columns' : 'gridTemplateColumns']: 'repeat(' + (query.isLoading ? cols : fitted) + ', minmax(0,1fr))' }}>
          {query.isLoading ? Array.from({ length: cols * rows }, (_,i) => <div key={i} className="aspect-[2/3] bg-chip rounded-lg animate-pulse" />) :
            items.slice(0, similar && mobile ? 6 : count).map(item => <DoubanCard key={item.id} item={item} onClick={() => open(String(item.id), item.title)} />)}
        </div>}
    </section>
  );
}

