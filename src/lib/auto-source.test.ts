import { expect, it } from 'vitest';
import { canResumeOn, resumeSeconds, segmentMbps } from './auto-source';
import { matchesAlive } from './live-channel-filter';

const source = { source: { key: 'b' }, result: { name: '测试', year: '2025' }, episodes: 3, ok: true, hasEpisode: true };
it('switches only to an available matching episode on a new source', () => {
  const matches = (candidate: typeof source) => canResumeOn(candidate, '测试', '2025', 2, new Set(['a']));
  expect(matches(source)).toBe(true);
  expect(matches({ ...source, source: { key: 'a' } })).toBe(false);
  expect(matches({ ...source, result: { ...source.result, name: '测试2' } })).toBe(false);
  expect(matches({ ...source, result: { ...source.result, year: '2024' } })).toBe(false);
  expect(matches({ ...source, episodes: 2 })).toBe(false);
  expect(matches({ ...source, hasEpisode: false })).toBe(false);
  expect(matches({ ...source, ok: false })).toBe(false);
});
it('reports measured Mbps only for completed transfers', () => {
  expect(segmentMbps(1000000, 500)).toBe('16.0');
  expect(segmentMbps(200, 0)).toBe('');
  expect(segmentMbps(0, 10)).toBe('');
});
it('never calls untested channels failed', () => {
  expect(matchesAlive(undefined, 'failed')).toBe(false);
  expect(matchesAlive({ ok: false }, 'failed')).toBe(true);
  expect(matchesAlive({ ok: true }, 'failed')).toBe(false);
});

it('keeps progress across repeated media resets and respects a backward seek', () => {
  let position = 0;
  for (const t of [360, 125.5, 0, NaN, Infinity, 0.5]) position = resumeSeconds(t, position);
  expect(position).toBe(125.5);
  expect(resumeSeconds(0, 0)).toBe(0);
});
