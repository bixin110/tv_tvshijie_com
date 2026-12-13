'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { revealOption } from './reveal-option';

type Option = { key: string; name: string };

export function Picker({ label, options, value, choose }: {
  label: string; options: Option[]; value: string; choose: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.key === value);
  return <>
    <button type="button" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { setOpen(true); }}
      className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-line bg-surface-raised px-3 py-3 text-sm hover:border-accent">
      <span className="shrink-0 text-muted text-xs">{label}</span>
      <span className="truncate text-content">{current?.name ?? '全部'}</span>
      <svg aria-hidden="true" className="ml-auto w-4 h-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <PickerDialog label={label} options={options} value={value} choose={choose} close={() => setOpen(false)} />}
  </>;
}

export function PickerDialog({ label, options, value, choose, close, renderOption }: {
  label: string;
  options: Option[];
  value?: string;
  choose?: (key: string) => void;
  close: () => void;
  renderOption?: (option: Option) => ReactNode;
}) {
  const [search, setSearch] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const visible = options.filter(o => o.name.toLowerCase().includes(search.trim().toLowerCase()));

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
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
    revealOption(list.current, list.current?.querySelector('[aria-pressed="true"]') ?? null, true);
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    return () => {
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      root.style.overflow = previous;
      panel.close();
    };
  }, []);

  return createPortal(
      <dialog ref={dialog} aria-label={'选择' + label}
        onCancel={e => { e.preventDefault(); close(); }}
        onClick={e => { if (e.target === e.currentTarget) close(); }}
        className="fixed inset-x-0 top-auto mx-auto mb-0 w-full max-w-full overflow-hidden rounded-t-2xl border border-line bg-surface-raised p-0 text-content shadow-2xl backdrop:bg-black/60 sm:top-0 sm:my-auto sm:max-w-md sm:rounded-2xl">
        <div className="flex flex-col max-h-[inherit] pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between pl-5 pr-2 pt-2 shrink-0">
            <h2 className="font-semibold">选择{label} <span className="text-xs font-normal text-muted">{visible.length}</span></h2>
            <button type="button" className="h-11 px-3 text-sm text-accent" onClick={() => close()}>关闭 ✕</button>
          </div>
          {options.length > 8 && <div className="px-4 py-2 shrink-0">
            <input type="search" aria-label={'搜索' + label} placeholder={'搜索' + label} value={search}
              onChange={e => { setSearch(e.target.value); if (list.current) list.current.scrollTop = 0; }}
              className="input w-full text-base" />
          </div>}
          <div ref={list} className="min-h-0 overflow-y-auto overscroll-contain px-3">
            {!visible.length && <p role="status" className="py-5 text-center text-sm text-muted">没有匹配项，请换个关键词</p>}
            {visible.map(o => renderOption ? renderOption(o) : <button type="button" key={o.key} aria-pressed={value === o.key}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-hover aria-pressed:bg-accent/10 aria-pressed:text-accent"
              onClick={() => { close(); choose?.(o.key); }}>
              <span className="break-all">{o.name}</span>{value === o.key && <span aria-hidden="true">✓</span>}
            </button>)}
          </div>
        </div>
      </dialog>, document.body);
}
