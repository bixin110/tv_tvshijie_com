export const HLS_UNSUPPORTED = '当前浏览器不支持 HLS 播放，请尝试其他片源或浏览器。';

export type HlsPlaybackMode = 'auto' | 'native' | 'hls-js';

export function supportsNativeHls(video: Pick<HTMLVideoElement, 'canPlayType'>) {
  return Boolean(video.canPlayType('application/vnd.apple.mpegurl') ||
    video.canPlayType('application/x-mpegURL'));
}

export function selectHlsPlayback(
  hlsJsSupported: boolean,
  video: Pick<HTMLVideoElement, 'canPlayType'>,
  mode: HlsPlaybackMode = 'auto',
) {
  if (mode === 'native') return supportsNativeHls(video) ? 'native' : 'unsupported';
  if (mode === 'hls-js') return hlsJsSupported ? 'hls-js' : 'unsupported';
  if (hlsJsSupported) return 'hls-js';
  if (supportsNativeHls(video)) return 'native';
  return 'unsupported';
}

export function isNativeMediaUrl(url: string): boolean {
  return /\.(mp4|m4v|mov|webm|ogv|ogg)$/i.test(url.split(/[?#]/, 1)[0]);
}
