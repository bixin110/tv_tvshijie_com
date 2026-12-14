import { SESSION_COOKIE, sessionFromCookieHeader, signSession } from '@/lib/auth';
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

export async function POST(req: NextRequest) {
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  const denied = () => new NextResponse('App 登录已过期，请在客户端重新登录。', { status: 403, headers });
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return denied();
  try {
    const raw = await req.text();
    if (raw.length > 512) return denied();
    const form = new URLSearchParams(raw);
    const fingerprint = form.get('fingerprint') ?? '';
    const verifier = form.get('verifier') ?? '';
    if (!/^[a-f0-9]{64}$/.test(fingerprint) || !/^[a-f0-9]{64}$/.test(verifier)) return denied();
    const host = req.headers.get('host') ?? new URL(req.url).host;
    const subject = appSiteSubject([host, fingerprint, appSiteSubject(verifier)].join(':'));
    if (readAppToken(form.get('handoff') ?? undefined, 'handoff') !== subject) return denied();
    const response = new NextResponse(null, { status: 303, headers: { ...headers, Location: '/?client=app' } });
    const options = { secure: true, httpOnly: true, sameSite: 'lax' as const, path: '/' };
    const maxAge = 90 * 24 * 60 * 60;
    response.cookies.set(APP_DEVICE_COOKIE, issueAppToken('device', fingerprint, maxAge), { ...options, maxAge });
    const { token, expiresAt } = signSession();
    response.cookies.set(SESSION_COOKIE, token, { ...options, maxAge: Math.floor((expiresAt - Date.now()) / 1000) });
    response.cookies.delete(APP_PENDING_COOKIE);
    return response;
  } catch {
    return denied();
  }
}
