import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NextRequest } from 'next/server.js';
import { PROOF_COOKIE } from './lib/proof.ts';
import { proxy } from './proxy.ts';

const cookieExpiring = (expiresAt: number) => {
  const message = `x\n0x${'a'.repeat(40)}\nExpiration Time: ${new Date(expiresAt).toISOString()}`;
  return `${btoa(message)}.0xabcd`;
};
const validCookie = cookieExpiring(Date.now() + 60_000);

function request(path: string, cookie?: string): NextRequest {
  const headers = cookie ? { cookie: `${PROOF_COOKIE}=${cookie}` } : undefined;
  return new NextRequest(`http://localhost${path}`, { headers });
}

const passesThrough = (response: Response) => response.headers.get('x-middleware-next') === '1';

test('redirects a page without a usable proof to /login', () => {
  for (const cookie of [undefined, 'garbage', cookieExpiring(Date.now() - 1)]) {
    const response = proxy(request('/', cookie));
    assert.equal(response.status, 307);
    assert.ok(response.headers.get('location')?.endsWith('/login'));
  }
});

test('returns 401 for an API call without a proof', () => {
  assert.equal(proxy(request('/api/data')).status, 401);
});

test('lets the public paths through without a proof', () => {
  for (const path of ['/login', '/api/auth/proof']) {
    assert.ok(passesThrough(proxy(request(path))), path);
  }
});

test('lets an unexpired proof reach pages and API', () => {
  for (const path of ['/', '/api/data']) {
    assert.ok(passesThrough(proxy(request(path, validCookie))), path);
  }
});

test('does not treat look-alike paths as public', () => {
  assert.equal(proxy(request('/login/x')).status, 307);
  assert.equal(proxy(request('/api/auth/proof2')).status, 401);
});
