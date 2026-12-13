import { describe, expect, it } from 'vitest';
import { channels, belongs, matches, type Entry } from './catalog';
import { defaultCategories } from './douban-categories';

describe('首页导航', () => {
  it('保留全部默认栏目，五个分类都有推荐', () => {
    const lists = channels.slice(0, 5).map(channel => defaultCategories().filter(c => belongs(channel, c)));
    expect(lists.every(list => list.length > 0)).toBe(true);
    expect(new Set(lists.flat().map(c => c.id)).size).toBe(defaultCategories().length);
  });
  it('区分电影、剧集和独立频道', () => {
    for (const [i, typeName] of ['喜剧片','国产剧','日本动漫','大陆综艺','纪录片'].entries()) {
      expect(channels.filter(c => matches(c, { typeName } as Entry))).toEqual([channels[i], '按片源']);
    }
  });
});
