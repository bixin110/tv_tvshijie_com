const categoryMarkers = /伦理片|倫理片|福利片|日本伦理|日本福利|韩国伦理|韩国福利|擦边短剧|网红主播|国产传媒|同性片/iu;
const explicitMarkers = /色情(?:片|电影|影片|视频|动漫|内容)|成人(?:片|影视|电影|影片|视频|动漫|专区|频道|内容|资源)|三级片|三級片|限制級|限制级|里番|无码|無碼|有码高清|有码视频|自拍偷拍|国产自拍|成人视频|福利视频|制服诱惑|黑丝诱惑|日本有码|(?:^|[^a-z0-9])(?:hentai|nsfw|xxx|jav|porn(?:ography)?|r\s*[-‐‑–—]?\s*18|18\s*\+)(?![a-z0-9])/iu;

function clean(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, 16000)
    .replace(/&#(x[\da-f]+|\d+);/gi, (entity, code: string) => {
      const point = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code);
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    })
    .replace(/&(?:nbsp|#160);/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/(?<=\p{Script=Han})[\s·・_-]+(?=\p{Script=Han})/gu, '');
}

export function isAdultContent(category: string | undefined): boolean {
  const text = clean(category);
  return categoryMarkers.test(text) || explicitMarkers.test(text) || /^(?:成人|福利|伦理|倫理|有码|有碼|cosplay|swag)$/iu.test(text.trim());
}

export function isAdultMedia(item: {
  isAdult?: boolean;
  typeName?: string;
  name?: string;
  title?: string;
  remarks?: string;
  desc?: string;
}): boolean {
  return item.isAdult === true || isAdultContent(item.typeName) ||
    [item.name, item.title, item.remarks, item.desc].some(value => explicitMarkers.test(clean(value)));
}

export function filterAdultResults<T extends Parameters<typeof isAdultMedia>[0]>(items: T[], enabled: boolean): T[] {
  return enabled ? items.filter(item => !isAdultMedia(item)) : items;
}
