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

test('accepts transaction counts and rejects a bad one', async () => {
  const counts = { transactions: '3', confirmedTransactions: '2', pendingTransactions: 1 };
  assert.deepEqual(await getOverviewStats(client(200, { ...overview, ...counts })), { ...overview, ...counts });
  await assert.rejects(getOverviewStats(client(200, { ...overview, pendingTransactions: {} })), /unexpected shape/);
});

function pagedClient(totalRows: number, urls: string[]): ApiClient {
  const fetcher: typeof fetch = async (url) => {
    urls.push(String(url));
    const apiPage = Number(new URL(String(url)).searchParams.get('page'));
    const first = (apiPage - 1) * 50;
    const rows = Array.from({ length: Math.max(0, Math.min(50, totalRows - first)) }, (_, index) => ({
      eoaAddress: `row${first + index}`,
      cumulativeVolume: '1',
      earnedRewards: '1',
      hasClaimedFunds: 0,
      time: 't',
      hash: `row${first + index}`,
      referrer: 'r',
      referee: 'e',
      status: 'PENDING',
      tokenFrom: null,
      amount: null,
      volume: null,
      tier: null,
      rewards: null,
    }));
    return Response.json({ rows, hasNext: first + 50 < totalRows });
  };
  return { baseUrl: 'https://api.example.test/', proof, fetcher };
}

const addresses = (page: { rows: { hash: string }[] }) => page.rows.map((row) => row.hash);

test('cuts the requested page size out of the API 50-row page', async () => {
  const urls: string[] = [];
  const first = await getTransactions(pagedClient(120, urls), 1, 10);
  assert.deepEqual(addresses(first), Array.from({ length: 10 }, (_, index) => `row${index}`));
  assert.equal(first.hasNext, true);
  assert.deepEqual(urls, ['https://api.example.test/api/admin/transactions?page=1']);
  const sixth = await getTransactions(pagedClient(120, []), 6, 10);
  assert.deepEqual(addresses(sixth)[0], 'row50');
});

test('joins two API pages for a 100-row page and reports the last page', async () => {
  const urls: string[] = [];
  const page = await getTransactions(pagedClient(120, urls), 1, 100);
  assert.equal(page.rows.length, 100);
  assert.equal(page.hasNext, true);
  assert.equal(urls.length, 2);
  const last = await getTransactions(pagedClient(120, []), 2, 100);
  assert.equal(last.rows.length, 20);
  assert.equal(last.hasNext, false);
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
  await assert.rejects(getReferrers(client(200, { rows: [{}], hasNext: false }), 1, 10), /unexpected shape/);
});

test('tryQuery falls back and tells a 401 apart', async (context) => {
  context.mock.method(console, 'error', () => {});
  const denied = await tryQuery(() => getOverviewStats(client(401, {})), null);
  const broken = await tryQuery(() => getOverviewStats(client(500, {})), null);
  assert.deepEqual(denied, { data: null, failed: true, unauthorized: true });
  assert.deepEqual(broken, { data: null, failed: true, unauthorized: false });
});
