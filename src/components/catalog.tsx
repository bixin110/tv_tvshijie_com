'use client';
import { useSearchParams } from 'next/navigation';
import { Picker } from './picker';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { catalogFields, type Entry } from '@/lib/catalog';
import type { SearchResultItem, SourceConfig } from '@/lib/types';
import { DoubanCard } from './video-card';

const filterParams = ['catalogTypeId', 'catalogRegion', 'catalogYear', 'catalogPerson'];

function updateCatalogUrl(update: (params: URLSearchParams) => void) {
  const url = new URL(window.location.href);
  update(url.searchParams);
  // Let Next.js update useSearchParams and preserve its own history metadata.
  window.history.replaceState(null, '', url);
}

export default function Catalog({ sources, filter, onPick }: {
  sources: SourceConfig[]; filter: boolean; onPick: (item: SearchResultItem) => void;
}) {
  const params = useSearchParams();
  const key = params.get('catalogSource');
  const available = sources.filter(s => !filter || !s.isAdult);
  const source = available.find(s => s.key === key) ?? available[0];
  if (!source) return <p className="clear-both py-6">请在设置中启用可用片源。</p>;
  return <section className="clear-both">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1 sm:max-w-sm">
        <Picker label="片源" options={available} value={source.key} choose={next => {
          if (next === source.key) return;
          updateCatalogUrl(params => {
            params.set('catalogSource', next);
            filterParams.forEach(param => params.delete(param));
          });
        }} />
      </div>
      <span className="shrink-0 text-xs text-muted">{available.length} 个片源</span>
    </div>
    <Results key={source.url + filter} {...{source, filter, onPick}} />
  </section>;
}

function Results({ source, filter, onPick }: {
  source: SourceConfig; filter: boolean; onPick: (item: SearchResultItem) => void;
}) {
  const params = useSearchParams();
  const values = filterParams.map(param =>
    params.get('catalogSource') === source.key ? params.get(param) ?? '' : ''
  );
  const setValues = (next: string[]) => {
    updateCatalogUrl(params => {
      params.set('catalogSource', source.key);
      filterParams.forEach((param, index) => {
        if (next[index]) params.set(param, next[index]);
        else params.delete(param);
      });
    });
  };
  const categories = useQuery({
    queryKey: ['catalog-types', source.url, filter],
    retry: false, staleTime: 3600000,
    queryFn: async ({ signal }): Promise<{ key: string; name: string }[]> => {
      const res = await fetch('/api/catalog', {
        method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: source.url, page: 1, categories: true, filter }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
  });
  const types = categories.data ?? [];
  const selectedType = types.find(type => type.key === values[0])?.key;
  const query = useInfiniteQuery({
    enabled: Boolean(selectedType),
    queryKey: ['catalog-by-type', source.url, filter, selectedType], initialPageParam: 1, staleTime: 300000, gcTime: 60 * 60_000,
    refetchOnMount: false, retry: false,
    queryFn: async ({ pageParam, signal }): Promise<{ rows: Entry[]; more: boolean }> => {
      const res = await fetch('/api/catalog', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: source.url, page: pageParam, filter, typeId: selectedType }) });
      if (!res.ok) throw new Error();
      return res.json();
    },
    getNextPageParam: (last, pages) => last.more && !pages.slice(0,-1).some(p => p.rows.length && p.rows.map(r => r.vodId).join() === last.rows.map(r => r.vodId).join()) ? pages.length + 1 : undefined,
  });
  const rows = [...new Map(query.data?.pages.flatMap(p => p.rows).filter(r => r.name && r.vodId).map(r => [r.vodId, r])).values()];
  const { isFetching } = query;
  const fields = catalogFields;
  const found = rows.filter(row => fields(row).slice(1).every((list, i) =>
    !values[i + 1] || list.includes(values[i + 1])
  ));
  return <>
    <div className="grid grid-cols-2 gap-2 my-3 text-sm sm:grid-cols-4">
      {types.length > 0 && (
        <Picker label="类型" options={[{ key: '', name: '请选择类型' }, ...types]}
          value={selectedType ?? ''} choose={key => {
            if (key !== selectedType) setValues([key, '', '', '']);
          }} />
      )}
      {selectedType && ['地区','年份','明星 / 导演'].map((label, index) => {
        const i = index + 1;
        const options = [...new Set(rows.flatMap(r => fields(r)[i]))].sort();
        if (i === 2) options.reverse();
        return <Picker key={label} label={label} value={values[i]}
          options={[{key: '', name: '全部'}, ...options.map(name => ({key: name, name}))]}
          choose={key => setValues(values.map((v,j) => j === i ? key : v))} />;
      })}
      {selectedType && <button className="col-span-full justify-self-end px-2 py-1 text-accent"
        onClick={() => setValues([selectedType, '', '', ''])}>重置筛选</button>}
    </div>
    <div role="status" className="mb-4 text-xs text-muted">
      {categories.isPending ? '正在读取影片类型…'
        : categories.isError ? <button onClick={() => void categories.refetch()}>类型加载失败，点击重试</button>
        : !types.length ? '这个片源没有返回分类，请切换片源。'
        : !selectedType ? '请选择类型，再加载影片。'
        : isFetching && !rows.length ? '正在加载所选类型…'
        : `已加载 ${rows.length} 部影片，匹配 ${found.length} 部`}
    </div>
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-[repeat(auto-fill,minmax(145px,1fr))] 2xl:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-2.5 lg:gap-4">
      {found.map(item => <DoubanCard key={item.vodId} item={{ title: item.name, cover: item.pic || '' }}
        onClick={() => onPick({ ...item, sourceName: source.name, sourceKey: source.key, isAdult: source.isAdult })} />)}
    </div>
    {selectedType && <div className="text-center py-5 text-sm">
      {query.isError ? <button onClick={() => void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())}>片源暂不可用，点击重试或切换片源</button>
        : query.hasNextPage ? <button className="btn-ghost" disabled={query.isFetching} onClick={() => void query.fetchNextPage()}>{query.isFetching ? '加载中…' : '加载更多影片'}</button>
        : !query.isLoading && !found.length && '暂无匹配影片，请重置筛选或更换片源。'}
    </div>}
  </>;
}
