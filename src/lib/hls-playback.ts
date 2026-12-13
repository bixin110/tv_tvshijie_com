export const HLS_UNSUPPORTED = '当前浏览器不支持 HLS 播放，请尝试其他片源或浏览器。';

export function selectHlsPlayback(hlsJsSupported: boolean, video: Pick<HTMLVideoElement, 'canPlayType'>, preferNative = false) {
  if (hlsJsSupported && !preferNative) return 'hls-js';
  if (video.canPlayType('application/vnd.apple.mpegurl') ||
      video.canPlayType('application/x-mpegURL')) return 'native';
  return hlsJsSupported ? 'hls-js' : 'unsupported';
}
