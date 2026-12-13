import type { NextConfig } from 'next';
import fs from 'node:fs';
import path from 'node:path';

/** 版本号以 package.json 为单一来源，构建时注入 process.env.APP_VERSION（/api/status 使用） */
function readAppVersion(): string {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {
      version?: string;
    };
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

const nextConfig: NextConfig = {
  // standalone 输出仅供 Docker 镜像构建使用（DOCKER_BUILD=1）；
  // 本地 next start 在 standalone 模式下不受支持，故按环境切换
  output: process.env.DOCKER_BUILD === '1' ? 'standalone' : undefined,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }],
      },
      ...['/api/auth', '/api/captcha'].map(source => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      })),
    ];
  },
  webpack(config, { isServer, webpack }) {
    if (isServer && process.env.LIBRETV_WORKER_BUILD === '1') {
      const network = path.resolve(process.cwd(), 'cloudflare/network.mjs');
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^@\/lib\/ssrf$/, network));
      config.resolve.alias['./ssrf$'] = network;
    }
    return config;
  },
  env: { APP_REVISION: process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7) || 'local', APP_VERSION: readAppVersion(), LIBRETV_WORKER_BUILD: process.env.LIBRETV_WORKER_BUILD || '0' },
  // 采集站/豆瓣等上游地址在运行时由用户配置，构建期无法枚举，关闭图片优化改用 <img>
  images: { unoptimized: true },
};

export default nextConfig;

