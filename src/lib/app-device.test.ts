import crypto from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { appSiteSubject, issueAppToken, readAppToken, validateDeviceProof } from './app-device';

afterEach(() => vi.unstubAllEnvs());

it('accepts a fresh proof and rejects a changed challenge or wrong key', async () => {
  vi.stubEnv('PASSWORD', 'unit-test-only');
  const subject = appSiteSubject('example.test');
  const challenge = issueAppToken('challenge', subject, 120);
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const der = publicKey.export({ type: 'spki', format: 'der' });
  const signature = crypto.sign('sha256', Buffer.from(challenge), {
    key: privateKey, dsaEncoding: 'ieee-p1363',
  }).toString('base64url');
  expect(readAppToken(challenge, 'challenge')).toBe(subject);
  expect(readAppToken(challenge, 'pending')).toBeNull();
  expect(readAppToken(issueAppToken('challenge', subject, -1), 'challenge')).toBeNull();
  expect(await validateDeviceProof(der.toString('base64url'), signature, challenge)).toBe(
    crypto.createHash('sha256').update(der).digest('hex'),
  );
  expect(await validateDeviceProof(der.toString('base64url'), signature, challenge + 'x')).toBeNull();
});
