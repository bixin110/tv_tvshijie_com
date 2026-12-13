'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { createPortal } from 'react-dom';

type SafariVideo = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSetPresentationMode?: (mode: 'inline' | 'picture-in-picture') => void;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
};

export function PicturePlayer({ enabled, children, fullscreenEpisode }: { enabled: boolean; children: ReactNode; fullscreenEpisode?: string }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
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
          <path d="M10 19H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3M6 8l4 4m0-4v4H6"/><rect x="13" y="12" width="9" height="7" rx="1.5"/>
        </svg>
      </button>, host)}
    {fullscreenEpisode && host?.closest('.art-video-player') && createPortal(
      <span className="fullscreen-episode">{fullscreenEpisode}</span>,
      host.closest('.art-video-player')!,
    )}
    {message && <span role="status" className="text-xs text-muted">{message}</span>}
  </>;
}
