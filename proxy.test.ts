import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NextRequest } from 'next/server.js';
import { createSession, loadAuthConfig, SESSION_COOKIE } from './lib/auth.ts';

const ADMIN = '0xabc0000000000000000000000000000000000001';
process.env.SESSION_SECRET = 'test-secret-test-secret-test-secret-1234';
process.env.DASHBOARD_DOMAIN = 'admin.example.test';
process.env.ADMIN_ADDRESSES = ADMIN;

const { proxy } = await import('./proxy.ts');

const validCookie = createSession(loadAuthConfig(), ADMIN, Date.now()).value;
const tamperedCookie = `${validCookie.slice(0, -1)}${validCookie.endsWith('0') ? '1' : '0'}`;

function request(path: string, cookie?: string): NextRequest {
  const headers = cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : undefined;
  return new NextRequest(`http://localhost${path}`, { headers });
}

const passesThrough = (response: Response) => response.headers.get('x-middleware-next') === '1';

test('redirects a page without a session to /login', () => {
  const response = proxy(request('/'));
  assert.equal(response.status, 307);
  assert.ok(response.headers.get('location')?.endsWith('/login'));
});

test('redirects a page with a tampered session to /login', () => {
  const response = proxy(request('/', tamperedCookie));
  assert.equal(response.status, 307);
  assert.ok(response.headers.get('location')?.endsWith('/login'));
});

test('returns 401 for an API call without a session', () => {
  assert.equal(proxy(request('/api/data')).status, 401);
});

test('lets the three public paths through without a session', () => {
  for (const path of ['/login', '/api/auth/nonce', '/api/auth/login']) {
    assert.ok(passesThrough(proxy(request(path))), path);
  }
});

test('lets a valid session reach pages and API', () => {
  for (const path of ['/', '/api/data']) {
    assert.ok(passesThrough(proxy(request(path, validCookie))), path);
  }
});

test('does not treat look-alike paths as public', () => {
  assert.equal(proxy(request('/login/x')).status, 307);
  assert.equal(proxy(request('/api/auth/nonce2')).status, 401);
});
