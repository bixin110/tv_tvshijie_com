import { isPasswordConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({
    application: 'tvshijie',
    protocolVersion: 1,
    loginConfigured: isPasswordConfigured(),
  }, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  });
}
