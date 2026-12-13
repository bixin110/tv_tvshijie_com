import { it, expect } from 'vitest';
import { searchAlternatives, sameFilm } from './switch-search';
import { catalogFields, needsCatalogPage, type Entry } from './catalog';

const sources = Array.from({length:126}, (_, i) => ({key: String(i), name: '源' + i, url: String(i)}));

it('checks all 126 sources with bounded concurrency even after a failed batch', async () => {
  const visited: string[] = [];
  const results: string[] = [];
  let active = 0, max = 0;
  const failures = await searchAlternatives(sources, new AbortController().signal, async batch => {
    expect(batch.length).toBeLessThanOrEqual(4);
    visited.push(...batch.map(s => s.key));
    max = Math.max(max, ++active);
    await Promise.resolve();
    active--;
    if (batch[0].key === '4') throw new Error('failed');
    return batch.map(s => ({ sourceKey: s.key, sourceName: s.name, name:'测试', vodId:'1' }));
  }, items => results.push(...items.map(s => s.sourceKey)));
  expect(max).toBe(3);
  expect(failures).toBe(1);
  expect(new Set(visited).size).toBe(126);
  expect(results).toHaveLength(122);
  expect(results).toContain('125');
});

it('cancels outstanding searches when the panel closes', async () => {
  const controller = new AbortController();
  let called = 0;
  await searchAlternatives(sources, controller.signal, async () => {
    called++;
    controller.abort();
    return [];
  }, () => { called++; });
  expect(called).toBe(1);
});

it('permits punctuation and quality suffixes without matching a different season', () => {
  expect(sameFilm('测试！【高清】', '测试')).toBe(true);
  expect(sameFilm('测试 第二季', '测试')).toBe(false);
  expect(sameFilm('测试解说', '测试')).toBe(false);
});

it('expands a two-film catalog without changing by-source pagination', () => {
  expect(needsCatalogPage('电影', 2, 1)).toBe(true);
  expect(needsCatalogPage('电影', 20, 2)).toBe(false);
  expect(needsCatalogPage('电影', 2, 12)).toBe(false);
  expect(needsCatalogPage('按片源', 2, 1)).toBe(false);
  expect(catalogFields({typeName:'动作片', genre:'动作,悬疑', area:'中国大陆 / 中国香港', year:'2026-01-02', cast:'演员甲 演员乙,导演甲'} as Entry))
    .toEqual([['动作','悬疑'],['大陆','香港'],['2026'],['演员甲','演员乙','导演甲']]);
});
