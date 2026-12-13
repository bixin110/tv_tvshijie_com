import { expect, it, vi } from 'vitest';
import { applyQqVideoAttributes, qqVideoAttributes } from './qq-video-fit';

it('writes X5 settings as actual video attributes for Android QQ Browser', () => {
  const video = { setAttribute: vi.fn() };
  applyQqVideoAttributes(video, qqVideoAttributes('Android 14 MQQBrowser/15.0'));
  expect(video.setAttribute).toHaveBeenCalledWith('x5-video-player-type', 'h5-page');
  expect(video.setAttribute).toHaveBeenCalledWith('x5-playsinline', 'true');
});

it('leaves other browsers alone', () => {
  const video = { setAttribute: vi.fn() };
  applyQqVideoAttributes(video, qqVideoAttributes('Android 14 Chrome/130.0'));
  expect(video.setAttribute).not.toHaveBeenCalled();
});
