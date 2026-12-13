import type { SearchResultItem } from './types';
export const channels = ['电影', '电视剧', '动漫', '综艺', '纪录片', '按片源'] as const;
export type Channel = typeof channels[number];
export type Entry = SearchResultItem & { cast: string; genre: string; catalogTypeId?: string };

export function belongs(channel: Channel, c: { type: string; tag: string }) {
  if (channel === '动漫') return /动画|动漫|番剧/.test(c.tag);
  if (channel === '综艺' || channel === '纪录片') return c.tag.includes(channel);
  return channel === '电影' ? c.type === 'movie' : c.type === 'tv' && !/动画|动漫|综艺|纪录片|番剧/.test(c.tag);
}

export function matches(channel: Channel, item: Entry) {
  const type = item.typeName || item.genre || '';
  if (channel === '按片源') return true;
  if (/纪录|记录片|纪实/.test(type)) return channel === '纪录片';
  if (/动漫|动画|番剧|国漫/.test(type)) return channel === '动漫';
  if (/综艺|真人秀|晚会/.test(type)) return channel === '综艺';
  if (/剧集|连续剧|(?<!喜)剧$|电视|美剧|泰剧|欧美剧|国产|日韩剧|港台剧|短剧|剧场/.test(type)) return channel === '电视剧';
  return channel === '电影' && /片|电影|动作|喜剧|剧情|科幻|爱情|恐怖|悬疑|战争|犯罪|惊悚|冒险|奇幻|灾难|传记/.test(type);
}

export function catalogFields(item: Entry) {
  const parts = (value?: string) => (value ?? '').split(/[,，、/|;；•\n]+/)
    .map(s => s.trim()).filter(s => s && !/^(未知|暂无|不详|null|undefined|0|N\/A)$/i.test(s));
  const genres = [...new Set([...parts(item.typeName), ...parts(item.genre)].map(s =>
    s.length > 2 && !/纪录片|动画片|短片/.test(s) ? s.replace(/片$/, '') : s))];
  const area = parts(item.area?.replace(/中国大陆|中国内地|内地/g, '大陆').replace(/中国(香港|台湾|澳门)/g, '$1').replace(/\s+/g, ','));
  const year = item.year?.match(/(?:19|20)\d{2}/)?.[0];
  return [genres, area, year ? [year] : [], parts(item.cast?.replace(/[\u4e00-\u9fff]\s+(?=[\u4e00-\u9fff])/g, s => s.trim()+','))];
}

export function needsCatalogPage(channel: Channel, count: number, pages: number) {
  return channel !== '按片源' && count < 20 && pages < 12;
}
