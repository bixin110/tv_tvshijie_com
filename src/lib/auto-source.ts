import { sameFilm } from './switch-search';

export function canResumeOn(candidate: {
  source: { key: string }; result: { name: string; year?: string };
  ok?: boolean; episodes?: number; hasEpisode?: boolean;
}, title: string, year: string | undefined, index: number, excluded: ReadonlySet<string>) {
  return Boolean(title.trim() && title !== '未知视频' && candidate.ok && candidate.hasEpisode &&
    sameFilm(candidate.result.name, title) && !excluded.has(candidate.source.key) &&
    (!year || !candidate.result.year || year === candidate.result.year) &&
    index >= 0 && (candidate.episodes ?? 0) > index);
}

export function segmentMbps(bytes: number, elapsedMs: number) {
  return bytes > 0 && elapsedMs > 0 && Number.isFinite(bytes / elapsedMs)
    ? (bytes * 8 / elapsedMs / 1000).toFixed(1) : '';
}
