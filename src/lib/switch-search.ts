import type { SearchResultItem, SourceConfig } from './types';
import { normalizeTitle } from './cms-parser';

export function sameFilm(a: string, b: string) {
  const clean = (s: string) => normalizeTitle(s.trim().replace(/\s*[【[(（]?\s*(?:高清|超清|蓝光|HD|1080P|4K)\s*[】\])）]?$/i, ''));
  return !!clean(a) && clean(a) === clean(b);
}

// Each worker request stays within the same fan-out as homepage searches.
export async function searchAlternatives(
  sources: SourceConfig[], signal: AbortSignal,
  search: (batch: SourceConfig[], accept: (items: SearchResultItem[]) => void) => Promise<SearchResultItem[]>,
  accept: (items: SearchResultItem[]) => void
) {
  let offset = 0, failures = 0;
  async function run() {
    while (!signal.aborted && offset < sources.length) {
      const batch = sources.slice(offset, offset += 4);
      try {
        const items = await search(batch, accept);
        if (!signal.aborted) accept(items);
      } catch {
        if (!signal.aborted) failures++;
      }
    }
  }
  await Promise.all([run(), run(), run()]);
  return failures;
}
