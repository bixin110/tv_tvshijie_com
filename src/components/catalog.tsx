'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { catalogFields, needsCatalogPage, matches, type Channel, type Entry } from '@/lib/catalog';
import type { SearchResultItem, SourceConfig } from '@/lib/types';
import { DoubanCard } from './video-card';

export default function Catalog({ sources, channel, filter, onPick }: {
  sources: SourceConfig[]; channel: Channel; filter: boolean; onPick: (item: SearchResultItem) => void;
}) {
  const [key, setKey] = useState('');
  const available = sources.filter(s => !filter || !s.isAdult);
  const source = available.find(s => s.key === key) ?? available[0];
  if (!source) return <p className="clear-both py-6">请在设置中启用可用片源。</p>;
  return <section className="clear-both">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1 sm:max-w-sm">
        <Picker label="片源" options={available} value={source.key} choose={setKey} />
      </div>
      <span className="shrink-0 text-xs text-muted">{available.length} 个片源</span>
    </div>
    <Results key={source.url + filter} {...{source, channel, filter, onPick}} />
  </section>;
}

function Results({ source, channel, filter, onPick }: {
  source: SourceConfig; channel: Channel; filter: boolean; onPick: (item: SearchResultItem) => void;
}) {
  const [values, setValues] = useState(['', '', '', '']);
  const categories = useQuery({
    queryKey: ['catalog-types', source.url],
    enabled: channel !== '按片源', retry: false, staleTime: 3600000,
    queryFn: async ({ signal }): Promise<Record<string, string>> => {
      const res = await fetch('/api/catalog', {
        method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: source.url, page: 1, categories: true }),
      });
      if (!res.ok) return {};
      return res.json();
    },
  });
  const types = categories.data ?? {};
  const typeId = channel === '按片源' ? undefined : types[channel] ??
    (channel === '电视剧' ? types['连续剧'] : types[channel + '片']);
  const [fallback, setFallback] = useState(false);
  const selectedType = fallback ? undefined : typeId;
  const query = useInfiniteQuery({
    enabled: !categories.isLoading,
    queryKey: ['catalog', source.url, filter, selectedType], initialPageParam: 1, staleTime: 300000, retry: false,
    queryFn: async ({ pageParam, signal }): Promise<{ rows: Entry[]; more: boolean }> => {
      const res = await fetch('/api/catalog', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: source.url, page: pageParam, filter, typeId: selectedType }) });
      if (!res.ok) throw new Error();
      return res.json();
    },
    getNextPageParam: (last, pages) => last.more && !pages.slice(0,-1).some(p => p.rows.length && p.rows.map(r => r.vodId).join() === last.rows.map(r => r.vodId).join()) ? pages.length + 1 : undefined,
  });
  const rows = [...new Map(query.data?.pages.flatMap(p => p.rows).filter(r => matches(channel, r) && r.name && r.vodId).map(r => [r.vodId, r])).values()];
  const { fetchNextPage, isFetching, hasNextPage, isError } = query;
  const loaded = query.data?.pages.length ?? 0;
  useEffect(() => {
    if (categories.isLoading || isFetching || !needsCatalogPage(channel, rows.length, loaded)) return;
    if (selectedType && !rows.length && (loaded || isError)) {
      setFallback(true);
    } else if (!isError && hasNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [categories.isLoading, isFetching, rows.length, channel, selectedType, loaded, isError, hasNextPage, fetchNextPage]);
  const fields = catalogFields;
  const found = rows.filter(r => fields(r).every((list,i) => !values[i] || list.includes(values[i])));
  return <>
    <div className="grid grid-cols-2 gap-2 my-3 text-sm sm:grid-cols-4">
      {['类型','地区','年份','明星 / 导演'].map((label,i) => {
        const options = [...new Set(rows.flatMap(r => fields(r)[i]))].sort();
        if (i === 2) options.reverse();
        return <Picker key={label} label={label} value={values[i]}
          options={[{key: '', name: '全部'}, ...options.map(name => ({key: name, name}))]}
          choose={key => setValues(values.map((v,j) => j === i ? key : v))} />;
      })}
      <button className="col-span-full justify-self-end px-2 py-1 text-accent" onClick={() => setValues(['','','',''])}>重置</button>
    </div>
    <p role="status" className="text-xs text-muted mb-4">{categories.isLoading || (isFetching && !rows.length) ? '正在读取片源…' : !rows.length ? '当前片源已加载的页面暂无匹配，请加载更多或换源。' : `${isFetching ? '正在补充影片 · ' : ''}已加载的${channel === '按片源' ? '影片' : channel} · 匹配 ${found.length} / ${rows.length} 部`}</p>
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-[repeat(auto-fill,minmax(145px,1fr))] 2xl:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-2.5 lg:gap-4">
      {found.map(item => <DoubanCard key={item.vodId} item={{ title: item.name, cover: item.pic || '' }}
        onClick={() => onPick({ ...item, sourceName: source.name, sourceKey: source.key, isAdult: source.isAdult })} />)}
    </div>
    <div className="text-center py-5 text-sm">
      {query.isError ? <button onClick={() => void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())}>片源暂不可用，点击重试或切换片源</button>
        : query.hasNextPage ? <button className="btn-ghost" disabled={query.isFetching} onClick={() => void query.fetchNextPage()}>{query.isFetching ? '加载中…' : '加载更多影片'}</button>
        : !query.isLoading && !found.length && '暂无匹配影片，请重置筛选或更换片源。'}
    </div>
  </>;
}


type Option = { key: string; name: string };

function Picker({ label, options, value, choose }: {
  label: string; options: Option[]; value: string; choose: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const current = options.find(o => o.key === value);
  const visible = open ? options.filter(o => o.name.toLowerCase().includes(search.trim().toLowerCase())) : [];

  useEffect(() => {
    const panel = dialog.current;
    if (!open || !panel) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    panel.showModal();
    const viewport = window.visualViewport;
    const resize = () => {
      const height = viewport?.height ?? window.innerHeight;
      panel.style.maxHeight = Math.min(520, height * (height < 460 ? .85 : .64)) + 'px';
      panel.style.bottom = Math.max(0, window.innerHeight - height - (viewport?.offsetTop ?? 0)) + 'px';
    };
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    return () => {
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      root.style.overflow = previous;
      panel.close();
    };
  }, [open]);

  return <>
    <button type="button" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { setSearch(''); setOpen(true); }}
      className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-line bg-surface-raised px-3 py-3 text-sm hover:border-accent">
      <span className="shrink-0 text-muted text-xs">{label}</span>
      <span className="truncate text-content">{current?.name ?? '全部'}</span>
      <svg aria-hidden="true" className="ml-auto w-4 h-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && createPortal(
      <dialog ref={dialog} aria-label={'选择' + label}
        onCancel={e => { e.preventDefault(); setOpen(false); }}
        onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
        className="fixed inset-x-0 top-auto mx-auto mb-0 w-full max-w-full overflow-hidden rounded-t-2xl border border-line bg-surface-raised p-0 text-content shadow-2xl backdrop:bg-black/60 sm:top-0 sm:my-auto sm:max-w-md sm:rounded-2xl">
        <div className="flex flex-col max-h-[inherit] pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between pl-5 pr-2 pt-2 shrink-0">
            <h2 className="font-semibold">选择{label} <span className="text-xs font-normal text-muted">{visible.length}</span></h2>
            <button type="button" className="h-11 px-3 text-sm text-accent" onClick={() => setOpen(false)}>关闭 ✕</button>
          </div>
          {options.length > 8 && <div className="px-4 py-2 shrink-0">
            <input type="search" aria-label={'搜索' + label} placeholder={'搜索' + label} value={search}
              onChange={e => { setSearch(e.target.value); if (list.current) list.current.scrollTop = 0; }}
              className="input w-full text-base" />
          </div>}
          <div ref={list} className="min-h-0 overflow-y-auto overscroll-contain px-3">
            {!visible.length && <p role="status" className="py-5 text-center text-sm text-muted">没有匹配项，请换个关键词</p>}
            {visible.map(o => <button type="button" key={o.key} aria-pressed={value === o.key}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-hover aria-pressed:bg-accent/10 aria-pressed:text-accent"
              onClick={() => { setOpen(false); choose(o.key); }}>
              <span className="break-all">{o.name}</span>{value === o.key && <span aria-hidden="true">✓</span>}
            </button>)}
          </div>
        </div>
      </dialog>, document.body)}
  </>;
}
