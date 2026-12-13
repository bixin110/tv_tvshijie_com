import assert from 'node:assert/strict';
import { isValidProxyUrl, isBlockedByDNS } from './network.mjs';

for (const url of ['http://localhost', 'https://127.0.0.1', 'http://[::1]',
  'http://[::ffff:10.0.0.1]', 'http://169.254.169.254', 'file:///tmp/a']) {
  assert.equal(isValidProxyUrl(url), false, url);
}
const url = 'https://example.com/video';
assert.equal(isValidProxyUrl(url), true);
assert.equal(await isBlockedByDNS(url, [async () => ['8.8.8.8'], async () => []]), false);
assert.equal(await isBlockedByDNS(url, [async () => ['8.8.8.8', '10.0.0.1']]), true);
assert.equal(await isBlockedByDNS(url, [async () => []]), true);
assert.equal(await isBlockedByDNS(url, [async () => { throw Error(); }]), true);
