'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';
import type { DoubanItem } from '@/lib/types';
import { SmartImage } from './smart-image';

export function Featured({ items, label, onPick }: {
  items: DoubanItem[]; label: string; onPick: (title: string) => void;
}) {
  const mode = useAppStore(s => s.imageProxyMode);
  const customProxy = useAppStore(s => s.customImageProxy);
  const [slide, setSlide] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const count = Math.min(5, items.length);
  useEffect(() => {
    if (paused || count < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      if (!document.hidden) setSlide(i => (i + 1) % count);
    }, 6500);
    return () => clearInterval(id);
  }, [count, paused]);
  if (!count) return null;
  const active = slide % count;
  const item = items[active];
  return <div className="grid min-w-0 md:grid-cols-[2fr_1fr] md:gap-3 mb-5 max-md:rounded-2xl max-md:border max-md:border-line max-md:overflow-hidden max-md:bg-card">
    <section aria-label="轮播推荐" className="relative isolate overflow-hidden md:rounded-2xl min-w-0 bg-slate-950 text-white">
      <div aria-hidden className="absolute inset-0 -z-10 blur-xl scale-125 opacity-55">
        <SmartImage url={item.cover} mode={mode} customProxy={customProxy} alt="" loading="eager" className="w-full h-full object-cover" />
      </div>
      <button onClick={() => onPick(item.title)} className="flex w-full h-full min-h-48 gap-3 sm:gap-5 items-center text-left bg-gradient-to-r from-slate-950/90 via-slate-950/50 to-transparent p-4 sm:p-6">
        <SmartImage url={item.cover} mode={mode} customProxy={customProxy} alt="" loading="eager" className="max-md:order-last max-md:ml-auto w-[100px] shrink-0 md:w-32 aspect-[2/3] object-cover rounded-xl shadow-xl ring-1 ring-white/15" />
        <span className="min-w-0 pb-6">
          <span className="text-xs font-medium text-cyan-200">{label} · 0{active+1} / 0{count}</span>
          <strong className="my-2 text-xl leading-tight sm:text-3xl line-clamp-2">{item.title}</strong>
          {item.rating && <span className="text-amber-300 text-sm mr-3">★ {item.rating}</span>}
          <span className="inline-block text-xs mt-1 text-white/90">搜索片源 →</span>
        </span>
      </button>
      <div className="absolute bottom-0 left-2 md:left-auto md:right-3 flex items-center">
        {items.slice(0,count).map((v,i) => <button key={v.id} aria-label={'推荐 '+v.title} aria-pressed={active === i}
          onClick={() => {setPaused(true); setSlide(i);}} className="px-1.5 py-4">
          <span className={'block rounded-full h-1.5 '+(i === active ? 'bg-cyan-300 w-5' : 'bg-white/50 w-2')} />
        </button>)}
        <button className="text-xs px-1 py-3 text-white/80" onClick={() => setPaused(!paused)}>{paused ? '轮播' : '暂停'}</button>
      </div>
    </section>
    <section className="bg-card md:border md:border-line md:rounded-2xl px-4 py-3 min-w-0">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-semibold">热门榜 <span className="font-normal text-faint text-xs">· 推荐源顺序</span></h2>
        {count > 3 && <button className="md:hidden text-xs text-accent py-1" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? '收起' : '展开前五'}</button>}
      </div>
      <ol>{items.slice(0,5).map((v,i) => <li key={v.id} className={i >= 3 && !expanded ? 'hidden md:block' : ''}>
        <button className="w-full flex items-center gap-3 py-1.5 text-sm hover:text-accent" onClick={() => onPick(v.title)}>
          <span className={['font-bold text-rose-400','font-bold text-orange-400','font-bold text-amber-400'][i] ?? 'text-faint'}>0{i+1}</span>
          <span className="truncate flex-1 text-left">{v.title}</span><span className="text-xs text-rating">{v.rating && '★ ' + v.rating}</span>
        </button>
      </li>)}</ol>
    </section>
  </div>;
}
