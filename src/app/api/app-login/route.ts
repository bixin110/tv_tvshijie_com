import { appSiteSubject, issueAppToken, readAppToken, validateDeviceProof } from '@/lib/app-device';
import { checkPassword, checkRateLimit, clearRateLimit, isPasswordConfigured } from '@/lib/auth';
import { challenge as makeCaptcha, validCaptcha } from '@/lib/captcha';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}

export async function POST(req: Request) {
  const reply = (data: object, status = 200) => Response.json(data, { status, headers });
  if (!isPasswordConfigured()) return reply({ error: 'unavailable' }, 503);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return reply({ error: 'invalid' }, 415);
  }
  try {
    const raw = await req.text();
    if (raw.length > 4096) return reply({ error: 'invalid' }, 413);
    const { action, challenge, key, signature, captcha, ticket, code, password, commitment } = JSON.parse(raw);
    if (![challenge, key, signature].every(value => typeof value === 'string')) {
      return reply({ error: 'invalid' }, 400);
    }
    const host = req.headers.get('host') ?? new URL(req.url).host;
    if (action === 'captcha') {
      if (readAppToken(challenge, 'challenge') !== appSiteSubject(host)) {
        return reply({ error: 'device' }, 403);
      }
      const fingerprint = await validateDeviceProof(key, signature, challenge);
      if (!fingerprint) return reply({ error: 'device' }, 403);
      const issued = makeCaptcha();
      return reply({
        svg: issued.svg,
        captcha: issued.cookie,
        ticket: issueAppToken('captcha', appSiteSubject([host, fingerprint, issued.cookie].join(':')), issued.ttl),
      });
    }
    if (action !== 'login' || typeof captcha !== 'string' || captcha.length > 120 ||
        typeof ticket !== 'string' || typeof password !== 'string' || password.length > 1024 ||
        typeof commitment !== 'string' || !/^[a-f0-9]{64}$/.test(commitment)) {
      return reply({ error: 'invalid' }, 400);
    }
    const fingerprint = await validateDeviceProof(key, signature, ticket + ':' + commitment);
    if (!fingerprint || readAppToken(ticket, 'captcha') !== appSiteSubject([host, fingerprint, captcha].join(':'))) {
      return reply({ error: 'device' }, 403);
    }
    const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkRateLimit(ip)) return reply({ error: 'limited' }, 429);
    if (!validCaptcha(captcha, code)) return reply({ error: 'captcha' }, 400);
    if (!checkPassword(password)) return reply({ error: 'password' }, 401);
    clearRateLimit(ip);
    const handoff = issueAppToken('handoff', appSiteSubject([host, fingerprint, commitment].join(':')), 30);
    return reply({ handoff, fingerprint });
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
}
