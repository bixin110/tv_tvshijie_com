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
  const id = items[slide % count]?.id;
  const [intro, setIntro] = useState({ id: '', text: '' });
  useEffect(() => {
    if (!id || !matchMedia('(min-width:1024px)').matches) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (document.hidden) return;
      try {
        const response = await fetch('/api/douban?subject=' + encodeURIComponent(id), { signal: controller.signal, priority: 'low' });
        if (!response.ok) return;
        const data = await response.json();
        if (data.intro && !controller.signal.aborted) setIntro({ id, text: data.intro });
      } catch { /* Optional metadata must never block the carousel. */ }
    }, 1200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id]);
  if (!count) return null;
  const active = slide % count;
  const item = items[active];
  return <div className="grid min-w-0 md:grid-cols-[2fr_1fr] md:gap-3 lg:grid-cols-[minmax(0,2.3fr)_minmax(320px,1fr)] lg:gap-5 lg:mb-8 mb-5 max-md:rounded-2xl max-md:border max-md:border-line max-md:overflow-hidden max-md:bg-card">
    <section aria-label="轮播推荐" className="spotlight relative isolate overflow-hidden md:rounded-2xl min-w-0 bg-slate-950 text-white">
      <div aria-hidden className="absolute inset-0 -z-10 blur-xl scale-125 opacity-55 lg:blur-md lg:scale-105 lg:opacity-60">
        <SmartImage url={item.cover} mode={mode} customProxy={customProxy} alt="" loading="eager" className="w-full h-full object-cover" />
      </div>
      <button onClick={() => onPick(item.title)} className="flex w-full h-full min-h-48 gap-3 sm:gap-5 items-center text-left bg-gradient-to-r from-slate-950/90 via-slate-950/50 to-transparent p-4 sm:p-6 lg:px-[5%] lg:gap-[5%] lg:from-slate-950 lg:via-slate-950/75">
        <SmartImage url={item.cover} mode={mode} customProxy={customProxy} alt="" loading="eager" className="max-md:order-last max-md:ml-auto w-[100px] shrink-0 md:w-32 lg:w-[clamp(150px,13vw,240px)] lg:order-last lg:ml-auto aspect-[2/3] object-cover rounded-xl shadow-xl ring-1 ring-white/15" />
        <span className="min-w-0 pb-6">
          <span className="text-xs font-medium text-cyan-200">{label} · 0{active+1} / 0{count}</span>
          <strong className="my-2 text-xl leading-tight sm:text-3xl lg:text-[clamp(30px,2.6vw,54px)] lg:leading-tight lg:my-4 line-clamp-2">{item.title}</strong>
          <span className="hidden lg:line-clamp-2 max-w-[52ch] text-sm leading-6 text-slate-200 min-h-12 mb-3">
            {intro.id === item.id ? intro.text : (item.isTv ? '剧集' : '电影') + ' · ' + label + '榜第 ' + (active+1) + ' 名 · 点击查看可用片源与清晰度'}
          </span>
          {item.rating && <span className="text-amber-300 text-sm mr-3">★ {item.rating}</span>}
          <span className="inline-block text-xs mt-1 text-white/90 lg:rounded-full lg:bg-cyan-400 lg:text-slate-950 lg:px-5 lg:py-2.5 lg:font-semibold lg:text-sm">搜索片源 →</span>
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
    <section className="bg-card md:border md:border-line md:rounded-2xl px-4 py-3 min-w-0 lg:p-6 lg:flex lg:flex-col">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-semibold lg:text-xl">热门榜 <span className="font-normal text-faint text-xs">· 推荐源顺序</span></h2>
        {count > 3 && <button className="md:hidden text-xs text-accent py-1" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? '收起' : '展开前五'}</button>}
      </div>
      <ol className="lg:grid lg:grid-rows-5 lg:flex-1">{items.slice(0,5).map((v,i) => <li key={v.id} className={i >= 3 && !expanded ? 'hidden md:block' : ''}>
        <button className="w-full flex items-center gap-3 py-1.5 text-sm hover:text-accent lg:h-full lg:px-2 lg:rounded-lg lg:hover:bg-hover lg:text-base" onClick={() => onPick(v.title)}>
          <span className={['font-bold text-rose-400','font-bold text-orange-400','font-bold text-amber-400'][i] ?? 'text-faint'}>0{i+1}</span>
          <span className="truncate flex-1 text-left">{v.title}</span><span className="text-xs text-rating">{v.rating && '★ ' + v.rating}</span>
        </button>
      </li>)}</ol>
    </section>
  </div>;
}
