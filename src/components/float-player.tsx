'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

function clamp(x: number, y: number, el: HTMLElement) {
  return {
    left: Math.max(6, Math.min(x, innerWidth - el.offsetWidth - 6)),
    top: Math.max(6, Math.min(y, innerHeight - el.offsetHeight - 10)),
  };
}

export function FloatPlayer({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [point, setPoint] = useState<{top: number; left: number} | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, y: 0 });
  const floating = !!point && enabled;
  useEffect(() => {
    if (!enabled) setPoint(null);
    if (!floating) return;
    const resize = () => {
      const el = frame.current;
      if (el) setPoint(p => p && innerWidth < 1024 ? clamp(p.left, p.top, el) : null);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [enabled, floating]);

  return <>
    <div ref={frame} style={floating ? point : undefined}
      className={floating ? 'fixed z-[41] w-[min(78vw,340px,110dvh)] rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/20 bg-black' : '-mx-4 sm:mx-0'}>
      <div hidden={!floating}>
        <div className="flex bg-slate-900 text-white text-xs">
          <button className="touch-none flex-1 text-left px-3 py-3 cursor-move select-none"
            onPointerDown={e => {
              const rect = frame.current!.getBoundingClientRect();
              drag.current = {x: e.clientX - rect.left, y: e.clientY - rect.top};
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId) || !frame.current) return;
              setPoint(clamp(e.clientX - drag.current.x, e.clientY - drag.current.y, frame.current));
            }}>⠿　拖动悬浮窗</button>
          <button className="px-3" onClick={() => setPoint(null)}>收起 ✕</button>
        </div>
      </div>
      <div className="screen-frame aspect-video bg-black sm:rounded-lg overflow-hidden">{children}</div>
    </div>
    {enabled && <button className="lg:hidden text-accent text-sm py-2.5" aria-pressed={floating}
      onClick={() => setPoint(floating ? null : { left: innerWidth, top: innerHeight * .45 })}>
      {floating ? '恢复原位' : '开启悬浮窗'}
    </button>}
  </>;
}
