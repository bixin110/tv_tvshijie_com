import { appSiteSubject, issueAppToken } from '@/lib/app-device';
import { isPasswordConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export function GET(req: Request) {
  const host = req.headers.get('host') ?? new URL(req.url).host;
  return Response.json({
    application: 'tvshijie',
    protocolVersion: 1,
    challenge: isPasswordConfigured() ? issueAppToken('challenge', appSiteSubject(host), 120) : null,
    loginConfigured: isPasswordConfigured(),
  }, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  });
}
