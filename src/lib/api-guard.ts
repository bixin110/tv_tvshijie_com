import { NextResponse } from 'next/server';
import { isPasswordConfigured, sessionFromCookieHeader } from './auth';

/** API Route 共享守卫：未配置密码返回 503，未登录返回 401 */
export function guardRequest(req: Request): NextResponse | null {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!isPasswordConfigured()) {
    return NextResponse.json(
      { error: '服务器未设置 PASSWORD 环境变量' },
      { status: 503, headers }
    );
  }
  if (!sessionFromCookieHeader(req.headers.get('cookie'))) {
    return NextResponse.json({ error: '未登录' }, { status: 401, headers });
  }
  return null;
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Block browser mutations initiated by another origin. Non-browser clients may omit Fetch Metadata. */
export function guardBrowserMutation(req: Request): NextResponse | null {
  const site = req.headers.get('sec-fetch-site');
  if (site !== 'cross-site' && site !== 'same-site') return null;
  return NextResponse.json({ error: '不允许跨站提交' }, {
    status: 403,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
