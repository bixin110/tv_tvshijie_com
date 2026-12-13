import { NextResponse } from 'next/server';
import { challenge } from '@/lib/captcha';

export const dynamic = 'force-dynamic';
export function GET(req: Request) {
  const { svg, cookie, ttl } = challenge();
  const res = new NextResponse(svg, { headers: {
    'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, no-store',
  }});
  res.cookies.set('ltv_challenge', cookie, {
    httpOnly: true, sameSite: 'strict', secure: new URL(req.url).protocol === 'https:', path: '/', maxAge: ttl,
  });
  return res;
}
