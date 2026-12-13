import { describe, expect, it } from 'vitest';
import { defaultCategories, completeCategories, normalizeDoubanCategories } from './douban-categories';

describe('首页默认栏目', () => {
  it('保留电影和剧集各自的热门栏目，重复补齐不增加条目', () => {
    const list = defaultCategories();
    expect(list.filter(c => c.type === 'movie')).toHaveLength(14);
    expect(list.filter(c => c.type === 'tv')).toHaveLength(10);
    expect(normalizeDoubanCategories(list)).toEqual(list);
    expect(completeCategories(completeCategories([]))).toEqual(list);
  });
  it('保留已有栏目顺序、名称和用户改过的标签', () => {
    const existing = [{ id: 'mine', type: 'movie' as const, name: '动作精选', tag: '动作片' }];
    const merged = completeCategories(existing);
    expect(merged[0]).toEqual(existing[0]);
    expect(merged.filter(c => c.tag === '动作片')).toHaveLength(1);
    expect(completeCategories(merged.slice(0, -1))).toHaveLength(24);
  });
});
