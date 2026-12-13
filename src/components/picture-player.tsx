'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

type SafariVideo = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSetPresentationMode?: (mode: 'inline' | 'picture-in-picture') => void;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
};

export function PicturePlayer({ enabled, children, label, page }: { enabled: boolean; children: ReactNode; label: string; page: string }) {
  const router = useRouter();
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    document.title = [label, page, '良家影视'].filter(Boolean).join(' | ');
  }, [label, page]);
  const frame = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const root = frame.current!;
    const locate = () => {
      const next = root.querySelector<HTMLElement>('.pip-host');
      setHost(prev => next ?? (prev?.isConnected ? prev : null));
    };
    locate();
    const observer = new MutationObserver(locate);
    observer.observe(root, { childList: true, subtree: true });
    const sync = () => {
      const video = host?.closest('.art-video-player')?.querySelector<SafariVideo>('video') ?? root.querySelector<SafariVideo>('video');
      setActive(Boolean(video && (document.pictureInPictureElement === video ||
        video.webkitPresentationMode === 'picture-in-picture')));
      setMessage('');
    };
    sync();
    const events = ['enterpictureinpicture', 'leavepictureinpicture', 'webkitpresentationmodechanged', 'loadedmetadata', 'emptied'];
    const target = host?.closest('.art-video-player') ?? root;
    events.forEach(event => target.addEventListener(event, sync, true));
    return () => { observer.disconnect(); events.forEach(event => target.removeEventListener(event, sync, true)); };
  }, [enabled, host]);

  useEffect(() => {
    if (!active) return;
    // Keep the owning player mounted when following ordinary site links.
    const follow = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin || link.target || link.hasAttribute('download') || link.href === location.href) return;
      event.preventDefault();
      event.stopPropagation();
      window.open(link.href, '_blank', 'noopener');
    };
    document.addEventListener('click', follow, true);
    return () => document.removeEventListener('click', follow, true);
  }, [active]);

  async function toggle() {
    const video = host?.closest('.art-video-player')?.querySelector<SafariVideo>('video');
    if (!video || !video.readyState) return setMessage('请先开始播放视频');
    setMessage('');
    try {
      if (document.pictureInPictureElement === video) await document.exitPictureInPicture();
      else if (video.webkitPresentationMode === 'picture-in-picture') video.webkitSetPresentationMode?.('inline');
      else if (document.pictureInPictureEnabled && video.requestPictureInPicture) await video.requestPictureInPicture();
      else if (video.webkitSetPresentationMode && video.webkitSupportsPresentationMode?.('picture-in-picture') !== false) {
        video.webkitSetPresentationMode('picture-in-picture');
      } else setMessage('当前浏览器未提供系统画中画');
    } catch {
      setMessage('画中画未开启，请检查浏览器和系统权限');
    }
  }

  return <>
    <div ref={frame} className="screen-frame aspect-video bg-black sm:rounded-lg overflow-hidden -mx-4 sm:mx-0">{children}</div>
    {host && createPortal(
      <button type="button" title={active ? '退出画中画' : '开启画中画'} aria-label="画中画" aria-pressed={active}
        className="flex items-center justify-center w-full h-full aria-pressed:text-cyan-400"
        onClick={e => { e.stopPropagation(); void toggle(); }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="2" y="4" width="20" height="16" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor"/>
        </svg>
      </button>, host)}
    {host?.closest('.art-video-player') && createPortal(
      <div className="play-heading" onClick={e => e.stopPropagation()}>
        <button type="button" aria-label="返回" className="w-11 h-11 shrink-0 grid place-items-center"
          onClick={() => {
            if (document.fullscreenElement) { void document.exitFullscreen(); return; }
            const player = host.closest('.art-video-player');
            if (player?.classList.contains('art-fullscreen-web')) {
              player.querySelector<HTMLElement>('.art-control-fullscreenWeb')?.click();
              return;
            }
            if (history.length > 1) router.back();
            else router.push('/');
          }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <span className="truncate font-medium">{label || page}</span>
      </div>, host.closest('.art-video-player')!)}
    {message && <span role="status" className="text-xs text-muted">{message}</span>}
  </>;
}
