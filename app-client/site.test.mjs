import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSite } from './ui/site.mjs';

test('accepts a host or HTTPS URL and stores only its origin', () => {
  assert.equal(normalizeSite(' example.com:8443 '), 'https://example.com:8443');
  assert.equal(normalizeSite('https://example.com/watch?x=1'), 'https://example.com');
});
test('rejects non-HTTPS URLs and credentials', () => {
  for (const value of ['', 'http://example.com', 'file:///tmp/a', 'https://user:secret@example.com', 'javascript:alert(1)']) {
    assert.throws(() => normalizeSite(value));
  }
});
