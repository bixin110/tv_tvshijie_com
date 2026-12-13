'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client-api';
import { useAppStore } from '@/lib/store';
import { DoubanCard } from './video-card';

function category(kind: string, series: boolean): ['movie' | 'tv', string] {
  if (/动漫|动画/.test(kind)) return /日本|日韩/.test(kind) ? ['tv', '日本动画'] : ['movie', '动画'];
  if (/纪录|记录片/.test(kind)) return ['tv', '纪录片'];
  if (/综艺/.test(kind)) return ['tv', '综艺'];
  const genre = kind.match(/动作|喜剧|爱情|科幻|悬疑|犯罪|恐怖|战争|剧情/)?.[0];
  if (genre && !series) return ['movie', genre + '片'];
  if (/剧|连续/.test(kind) || series) {
    const region = kind.match(/国产|大陆|香港|韩国|日本|美国|英国|港剧|韩剧|日剧|美剧|英剧/)?.[0];
    if (!region) return ['tv', '热门'];
    if (/国产|大陆/.test(region)) return ['tv', '国产剧'];
    return ['tv', region === '香港' ? '港剧' : region[0] + '剧'];
  }
  return ['movie', '热门'];
}

export default function VideoShelf({ similar = false, title = '', kind = '', series = false }: {
  similar?: boolean; title?: string; kind?: string; series?: boolean;
}) {
  const router = useRouter();
  const enabled = useAppStore(s => s.doubanEnabled);
  const ref = useRef<HTMLElement>(null);
  const [cols, setCols] = useState(2);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setCols(Math.max(1, Math.min(10, Math.floor((width + 10) / (width < 480 ? 116 : 144)))));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [enabled]);
  const [type, tag] = similar ? category(kind, series) : ['movie' as const, '豆瓣高分'];
  const query = useQuery({
    queryKey: ['video-shelf', type, tag],
    queryFn: ({signal}) => api.douban(type, tag, 0, 40, signal),
    staleTime: 300000, retry: false, enabled,
  });
  if (!enabled) return null;
  const normalize = (v: string) => v.replace(/[\s·：:！!，,。]/g, '').toLowerCase();
  const current = normalize(title);
  const seen = new Set([current]);
  const items = (query.data?.items ?? []).filter(item => {
    const key = normalize(item.title);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const score = (v: string) => [...new Set(normalize(v))].filter(c => current.includes(c)).length;
  if (similar) items.sort((a,b) => score(b.title) - score(a.title));
  const rows = similar && cols <= 2 ? 3 : 2;
  const count = Math.min(cols * rows, Math.max(cols, Math.floor(items.length / cols) * cols));
  const specific = similar && tag !== '热门';
  return (
    <section ref={ref} className="mt-5 min-w-0" aria-label={similar ? '相似视频' : '推荐视频'}>
      <h2 className="text-base font-semibold mb-3">{similar ? '相似视频' : '推荐视频'}
        {similar && <span className="ml-2 text-xs font-normal text-muted">{specific ? tag : type === 'tv' ? '热门剧集' : '热门电影'}</span>}
      </h2>
      {query.isError ? <button className="text-sm text-muted" onClick={() => void query.refetch()}>推荐加载失败，点击重试</button> :
        !items.length && !query.isLoading ? <p className="text-sm text-muted">暂无推荐</p> :
        <div className="grid gap-2.5" style={{gridTemplateColumns: 'repeat(' + Math.min(cols, items.length || cols) + ', minmax(0,1fr))'}}>
          {query.isLoading ? Array.from({ length: cols * rows }, (_,i) => <div key={i} className="aspect-[2/3] bg-chip rounded-lg animate-pulse" />) :
            items.slice(0,count).map(item => <DoubanCard key={item.id} item={item} onClick={() => router.push('/?s=' + encodeURIComponent(item.title))} />)}
        </div>}
    </section>
  );
}

