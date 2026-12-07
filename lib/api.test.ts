import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UnauthorizedError, getOverviewStats, getReferrers, getTransactions, tryQuery, type ApiClient } from './api.ts';

const proof = { message: 'line one\nline two', signature: '0xabcd', address: '0x0', expiresAt: 0 };
const overview = {
  totalVolume: '1',
  confirmedVolume: '1',
  totalRewards: '1',
  confirmedRewards: '1',
  referees: '1',
  referrers: '1',
};

interface Seen {
  url?: string;
  init?: RequestInit;
}

function client(status: number, body: unknown, seen: Seen = {}): ApiClient {
  const fetcher: typeof fetch = async (url, init) => {
    Object.assign(seen, { url: String(url), init });
    return Response.json(body, { status });
  };
  return { baseUrl: 'https://api.example.test/', proof, fetcher };
}

test('accepts an overview with or without a transactions count', async () => {
  assert.deepEqual(await getOverviewStats(client(200, { ...overview, transactions: '5' })), { ...overview, transactions: '5' });
  await assert.rejects(getOverviewStats(client(200, { ...overview, transactions: {} })), /unexpected shape/);
});

test('asks the API for the requested page and size', async () => {
  const seen: Seen = {};
  await getReferrers(client(200, { rows: [], hasNext: false }, seen), 2, 25);
  assert.equal(seen.url, 'https://api.example.test/api/admin/referrers?page=2&pageSize=25');
  await getTransactions(client(200, { rows: [], hasNext: false }, seen), 1, 100);
  assert.equal(seen.url, 'https://api.example.test/api/admin/transactions?page=1&pageSize=100');
});

test('sends the proof headers to the admin route', async () => {
  const seen: Seen = {};
  assert.deepEqual(await getOverviewStats(client(200, overview, seen)), overview);
  assert.equal(seen.url, 'https://api.example.test/api/admin/overview');
  assert.deepEqual(seen.init?.headers, { 'x-wallet-message': btoa(proof.message), 'x-wallet-signature': '0xabcd' });
  assert.equal(seen.init?.redirect, 'error');
});

test('throws UnauthorizedError on 401', async () => {
  await assert.rejects(getOverviewStats(client(401, {})), UnauthorizedError);
});

test('rejects a server error and an unexpected shape', async () => {
  await assert.rejects(getOverviewStats(client(500, {})), /answered 500/);
  await assert.rejects(getReferrers(client(200, { rows: [{}], hasNext: false }), 1, 50), /unexpected shape/);
});

test('tryQuery falls back and tells a 401 apart', async (context) => {
  context.mock.method(console, 'error', () => {});
  const denied = await tryQuery(() => getOverviewStats(client(401, {})), null);
  const broken = await tryQuery(() => getOverviewStats(client(500, {})), null);
  assert.deepEqual(denied, { data: null, failed: true, unauthorized: true });
  assert.deepEqual(broken, { data: null, failed: true, unauthorized: false });
});
