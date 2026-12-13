export function qqVideoAttributes(userAgent: string): Record<string, string> {
  return /Android/i.test(userAgent) && /MQQBrowser/i.test(userAgent)
    ? { 'webkit-playsinline': 'true', 'x5-playsinline': 'true', 'x5-video-player-type': 'h5-page' }
    : {};
}

// ArtPlayer's moreVideoAttr assigns properties, which do not reflect X5 attributes.
export function applyQqVideoAttributes(video: Pick<HTMLVideoElement, 'setAttribute'>, attributes: Record<string, string>) {
  for (const [name, value] of Object.entries(attributes)) video.setAttribute(name, value);
}

export function attachQqVideoFit(video: HTMLVideoElement, frame: HTMLElement) {
  const sync = () => {
    const { videoWidth, videoHeight } = video;
    const { clientWidth, clientHeight } = frame;
    if (!videoWidth || !videoHeight || !clientWidth || !clientHeight) {
      video.style.removeProperty('--qq-video-width');
      video.style.removeProperty('--qq-video-height');
      return;
    }
    const scale = Math.min(clientWidth / videoWidth, clientHeight / videoHeight);
    video.style.setProperty('--qq-video-width', `${videoWidth * scale}px`);
    video.style.setProperty('--qq-video-height', `${videoHeight * scale}px`);
  };
  const events = ['loadedmetadata', 'loadeddata', 'canplay', 'resize', 'playing', 'emptied'];
  events.forEach(event => video.addEventListener(event, sync));
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync);
  observer?.observe(frame);
  window.addEventListener('resize', sync);
  sync();
  return () => {
    observer?.disconnect();
    events.forEach(event => video.removeEventListener(event, sync));
    window.removeEventListener('resize', sync);
  };
}
