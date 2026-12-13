import { expect, it, vi } from 'vitest';
import { selectHlsPlayback } from './hls-playback';

it('keeps HLS.js when supported and uses native HLS otherwise', () => {
  const video = { canPlayType: vi.fn(() => 'maybe' as const) };
  expect(selectHlsPlayback(true, video)).toBe('hls-js');
  expect(video.canPlayType).not.toHaveBeenCalled();
  expect(selectHlsPlayback(false, video)).toBe('native');
});

it('checks both HLS MIME types before reporting lack of support', () => {
  const video = { canPlayType: (mime: string) => mime === 'application/x-mpegURL' ? 'probably' as const : '' as const };
  expect(selectHlsPlayback(false, video)).toBe('native');
  expect(selectHlsPlayback(false, { canPlayType: () => '' })).toBe('unsupported');
});

it('respects the manually selected engine and rejects unsupported modes', () => {
  const native = { canPlayType: () => 'maybe' as const };
  const noNative = { canPlayType: () => '' as const };
  expect(selectHlsPlayback(true, native, 'native')).toBe('native');
  expect(selectHlsPlayback(true, native, 'hls-js')).toBe('hls-js');
  expect(selectHlsPlayback(false, native, 'hls-js')).toBe('unsupported');
  expect(selectHlsPlayback(true, noNative, 'native')).toBe('unsupported');
});
