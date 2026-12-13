import { expect, it } from 'vitest';
import { filterAdultResults, isAdultMedia } from './adult-filter';
import { parseDetail, parseSearchList } from './cms-parser';

const source = { key: 'sample', name: '样例', url: '' };

it('checks source flags and encoded or obfuscated labels', () => {
  expect(isAdultMedia({ name: '样例', isAdult: true })).toBe(true);
  expect(isAdultMedia({ title: '样例 Ｒ－１８' })).toBe(true);
  expect(isAdultMedia({ desc: '<b>成 人</b>&#24433;&#29255;' })).toBe(true);
  expect(isAdultMedia({ title: '城市福利调查', typeName: '纪录片' })).toBe(false);
  expect(isAdultMedia({ title: '第18集', remarks: '更新至18集' })).toBe(false);
});

it('filters misclassified entries and falls back to the category ID', () => {
  const list = [
    { vod_id: '1', vod_name: '样例甲', type_name: '剧情片', vod_tag: '限制级' },
    { vod_id: '2', vod_name: '样例乙', type_id: 4 },
    { vod_id: '3', vod_name: '样例丙', type_name: '纪录片' },
  ];
  const rows = parseSearchList({ list, class: [{ type_id: 4, type_name: '成人专区' }] }, source);
  expect(filterAdultResults(rows, true).map(row => row.vodId)).toEqual(['3']);
  expect(filterAdultResults(rows, false)).toEqual(rows);
  expect(parseDetail({ list }, source).videoInfo.isAdult).toBe(true);
});
