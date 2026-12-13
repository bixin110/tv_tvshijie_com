import { Suspense } from 'react';
import { Header } from '@/components/header';
import { BackToTop } from '@/components/back-to-top';
import { SiteFooter } from '@/components/site-footer';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  keywords: ['在线视频', '视频搜索'],
  title: {
    default: '良家影视 - 免费在线视频搜索与观看平台',
    template: '%s - 良家影视',
  },
  description:
    '良家影视 是一个免费的在线视频搜索平台，无广告、安全，提供来自多个视频源的内容搜索与观看服务，无需注册即可使用。',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/liangjia.png', apple: '/liangjia.png' },
};

export const viewport: Viewport = {
  themeColor: '#0b101a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/api/status" as="fetch" crossOrigin="anonymous" />
        {/* 首屏前同步主题，避免亮暗闪烁 */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('libretv-theme')||'dark';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})()",
          }}
        />
      </head>
      <body>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Suspense fallback={<div className="h-14" />}><Header /></Suspense>
            {children}
            <SiteFooter />
            <BackToTop />
          </div>
        </Providers>
      </body>
    </html>
  );
}
