import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '良家影视 - 免费在线视频搜索与观看平台',
    short_name: '良家影视',
    description: '免费在线视频搜索与观看平台',
    start_url: '/',
    display: 'standalone',
    background_color: '#111111',
    theme_color: '#0b101a',
    icons: [{ src: '/liangjia.png', sizes: '80x80', type: 'image/png' }],
  };
}
