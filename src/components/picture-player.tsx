'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type SafariVideo = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSetPresentationMode?: (mode: 'inline' | 'picture-in-picture') => void;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
};

export function PicturePlayer({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const root = frame.current!;
    const sync = () => {
      const video = root.querySelector<SafariVideo>('video');
      setActive(Boolean(video && (document.pictureInPictureElement === video ||
        video.webkitPresentationMode === 'picture-in-picture')));
      setMessage('');
    };
    sync();
    const events = ['enterpictureinpicture', 'leavepictureinpicture', 'webkitpresentationmodechanged', 'loadedmetadata', 'emptied'];
    events.forEach(event => root.addEventListener(event, sync, true));
    return () => events.forEach(event => root.removeEventListener(event, sync, true));
  }, [enabled]);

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
    const video = frame.current?.querySelector<SafariVideo>('video');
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
    {enabled && <div className="lg:hidden flex items-center gap-3 text-xs text-muted">
      <button className="shrink-0 text-accent text-sm py-3" aria-pressed={active} onClick={toggle}>
        {active ? '退出画中画' : '开启画中画'}
      </button>
      <span role="status">{message || (active ? '请保留此页，站内链接将在新标签打开' : '')}</span>
    </div>}
  </>;
}
