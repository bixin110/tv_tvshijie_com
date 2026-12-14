import crypto from 'node:crypto';
import { getPassword } from './auth';

export const APP_PENDING_COOKIE = 'tvshijie_app_pending';
export const APP_DEVICE_COOKIE = 'tvshijie_app_device';

function sign(payload: string) {
  return crypto.createHmac('sha256', getPassword()).update('tvshijie-device-v1:' + payload).digest();
}

export function issueAppToken(kind: 'challenge' | 'pending' | 'device' | 'captcha' | 'handoff', subject: string, seconds: number) {
  const payload = [kind, subject, Date.now() + seconds * 1000, crypto.randomBytes(16).toString('hex')].join('.');
  return payload + '.' + sign(payload).toString('base64url');
}

export function readAppToken(token: string | undefined, kind: string) {
  if (!token || token.length > 256 || !getPassword()) return null;
  const parts = token.split('.');
  if (parts.length !== 5 || parts[0] !== kind || !/^[a-f0-9]{64}$/.test(parts[1]) ||
      !/^\d{13}$/.test(parts[2]) || Number(parts[2]) <= Date.now() ||
      !/^[A-Za-z0-9_-]{43}$/.test(parts[4])) return null;
  const mac = Buffer.from(parts[4], 'base64url');
  return crypto.timingSafeEqual(mac, sign(parts.slice(0, 4).join('.'))) ? parts[1] : null;
}

export function appSiteSubject(host: string) {
  return crypto.createHash('sha256').update(host.toLowerCase()).digest('hex');
}

export async function validateDeviceProof(publicKey: string, signature: string, message: string) {
  if (!/^[A-Za-z0-9_-]{120,124}$/.test(publicKey) || !/^[A-Za-z0-9_-]{86}$/.test(signature)) return null;
  try {
    const der = Buffer.from(publicKey, 'base64url');
    const key = await crypto.webcrypto.subtle.importKey('spki', Uint8Array.from(der), {
      name: 'ECDSA', namedCurve: 'P-256',
    }, false, ['verify']);
    const verified = await crypto.webcrypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' }, key,
      Uint8Array.from(Buffer.from(signature, 'base64url')), new TextEncoder().encode(message),
    );
    if (!verified) return null;
    return crypto.createHash('sha256').update(der).digest('hex');
  } catch { return null; }
}
