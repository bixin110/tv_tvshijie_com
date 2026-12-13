import { expect, it } from 'vitest';
import { guardBrowserMutation } from './api-guard';

it.each(['cross-site', 'same-site'])('blocks browser mutations marked %s', site => {
  const res = guardBrowserMutation(new Request('https://example.test/api/auth', {
    method: 'POST', headers: { 'Sec-Fetch-Site': site },
  }));
  expect(res?.status).toBe(403);
  expect(res?.headers.get('cache-control')).toBe('private, no-store');
});

it.each([undefined, 'same-origin'])('allows legitimate clients with Fetch Metadata %s', site => {
  const headers = site ? { 'Sec-Fetch-Site': site } : undefined;
  expect(guardBrowserMutation(new Request('https://example.test/api/auth', { method: 'POST', headers }))).toBeNull();
});
