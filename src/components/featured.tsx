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
  return <div className="grid md:grid-cols-[2fr_1fr] gap-3 mb-5">
    <section aria-label="轮播推荐" className="relative isolate overflow-hidden rounded-2xl bg-slate-950 text-white">
      <div aria-hidden className="absolute inset-0 -z-10 blur-2xl scale-125 opacity-50">
        <SmartImage url={item.cover} mode={mode} customProxy={customProxy} alt="" loading="eager" className="w-full h-full object-cover" />
      </div>
      <button onClick={() => onPick(item.title)} className="flex w-full h-full min-h-48 gap-4 items-center text-left bg-gradient-to-r from-black/70 to-transparent p-4 sm:p-6">
        <SmartImage url={item.cover} mode={mode} customProxy={customProxy} alt="" loading="eager" className="w-24 sm:w-32 aspect-[2/3] object-cover rounded-lg shadow-xl" />
        <span className="min-w-0 pb-7">
          <span className="text-xs text-cyan-200">{label} · 精选推荐</span>
          <strong className="my-2 text-xl sm:text-3xl line-clamp-2">{item.title}</strong>
          {item.rating && <span className="text-amber-300 text-sm">★ {item.rating}</span>}
          <span className="block text-xs mt-2 text-white/80">搜索片源 →</span>
        </span>
      </button>
      <div className="absolute bottom-1 right-3 flex items-center">
        {items.slice(0,count).map((v,i) => <button key={v.id} aria-label={'推荐 '+v.title} aria-pressed={active === i}
          onClick={() => {setPaused(true); setSlide(i);}} className="p-2 py-4">
          <span className={'block rounded-full h-1.5 '+(i === active ? 'bg-cyan-300 w-5' : 'bg-white/50 w-2')} />
        </button>)}
        <button className="text-xs px-2 py-3" onClick={() => setPaused(!paused)}>{paused ? '轮播' : '暂停'}</button>
      </div>
    </section>
    <section className="bg-card border border-line rounded-2xl px-4 py-3 min-w-0">
      <h2 className="text-sm font-semibold mb-1">热门排行榜 <span className="font-normal text-faint text-xs">· {label} · 推荐源顺序</span></h2>
      <ol>{items.slice(0,5).map((v,i) => <li key={v.id}>
        <button className="w-full flex items-center gap-3 py-1.5 text-sm hover:text-accent" onClick={() => onPick(v.title)}>
          <span className={i < 3 ? 'font-bold text-orange-400' : 'text-faint'}>0{i+1}</span>
          <span className="truncate flex-1 text-left">{v.title}</span><span className="text-xs text-rating">{v.rating}</span>
        </button>
      </li>)}</ol>
    </section>
  </div>;
}
