import { sessionFromCookieHeader } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { appSiteSubject, APP_DEVICE_COOKIE, APP_PENDING_COOKIE, issueAppToken, readAppToken, validateDeviceProof } from '@/lib/app-device';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const host = req.headers.get('host') ?? url.host;
  const challenge = url.searchParams.get('challenge');
  const subject = readAppToken(challenge ?? undefined, 'challenge');
  const fingerprint = challenge && subject === appSiteSubject(host)
    ? await validateDeviceProof(url.searchParams.get('key') ?? '', url.searchParams.get('signature') ?? '', challenge)
    : null;
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  if (!fingerprint) return new NextResponse('App 设备验证失败，请返回客户端重试。', { status: 403, headers });

  const enrolled = readAppToken(req.cookies.get(APP_DEVICE_COOKIE)?.value, 'device');
  const response = new NextResponse(null, { status: 303, headers: { ...headers, Location: enrolled === fingerprint && sessionFromCookieHeader(req.headers.get('cookie')) ? '/?client=app' : '/?client=app&appEnroll=1' } });
  response.cookies.set(APP_PENDING_COOKIE, issueAppToken('pending', fingerprint, 300), {
    secure: true, httpOnly: true, sameSite: 'lax', path: '/', maxAge: 300,
  });
  return response;
}
