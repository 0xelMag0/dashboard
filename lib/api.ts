// Explicit extensions so node --test can import this file.
import { proofHeaders, type Proof } from './proof.ts';

const TIMEOUT_MS = 10_000;
const UNAUTHORIZED_STATUS = 401;

export type Cell = string | number | null;

export interface OverviewData {
  totalVolume: string;
  confirmedVolume: string;
  totalRewards: string;
  confirmedRewards: string;
  referees: string;
  referrers: string;
  // Older backends do not send it yet.
  transactions?: Cell;
  confirmedTransactions?: Cell;
  pendingTransactions?: Cell;
}

export const EMPTY_OVERVIEW: OverviewData = {
  totalVolume: '0',
  confirmedVolume: '0',
  totalRewards: '0',
  confirmedRewards: '0',
  referees: '0',
  referrers: '0',
};

export interface ReferrerRow {
  eoaAddress: string;
  cumulativeVolume: Cell;
  earnedRewards: Cell;
  hasClaimedFunds: Cell;
}

export interface TransactionRow {
  time: string;
  hash: string;
  referrer: string;
  referee: string;
  tokenFrom: Cell;
  amount: Cell;
  volume: Cell;
  tier: Cell;
  rewards: Cell;
  status: string;
}

export interface Page<Row> {
  rows: Row[];
  hasNext: boolean;
}

export interface ApiClient {
  readonly baseUrl: string;
  readonly proof: Proof;
  readonly fetcher: typeof fetch;
}

export class UnauthorizedError extends Error {
  override name = 'UnauthorizedError';
}

type Guard<T> = (value: unknown) => value is T;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const isCell = (value: unknown) => value === null || typeof value === 'string' || typeof value === 'number';

function shape<T>(texts: (keyof T & string)[], cells: (keyof T & string)[] = []): Guard<T> {
  return (value: unknown): value is T =>
    isRecord(value) && texts.every((key) => typeof value[key] === 'string') && cells.every((key) => isCell(value[key]));
}

function listOf<T>(item: Guard<T>): Guard<T[]> {
  return (value: unknown): value is T[] => Array.isArray(value) && value.every(item);
}

function pageOf<T>(item: Guard<T>): Guard<Page<T>> {
  return (value: unknown): value is Page<T> =>
    isRecord(value) && typeof value.hasNext === 'boolean' && listOf(item)(value.rows);
}

const hasOverviewTexts = shape<OverviewData>([
  'totalVolume',
  'confirmedVolume',
  'totalRewards',
  'confirmedRewards',
  'referees',
  'referrers',
]);
const OPTIONAL_COUNTS = ['transactions', 'confirmedTransactions', 'pendingTransactions'] as const;
const isOverview = (value: unknown): value is OverviewData =>
  hasOverviewTexts(value) && OPTIONAL_COUNTS.every((key) => value[key] === undefined || isCell(value[key]));
const isReferrerPage = pageOf(shape<ReferrerRow>(['eoaAddress'], ['cumulativeVolume', 'earnedRewards', 'hasClaimedFunds']));
const isTransactionPage = pageOf(
  shape<TransactionRow>(['time', 'hash', 'referrer', 'referee', 'status'], ['tokenFrom', 'amount', 'volume', 'tier', 'rewards']),
);

async function read<T>(client: ApiClient, path: string, guard: Guard<T>): Promise<T> {
  const response = await client.fetcher(`${client.baseUrl.replace(/\/+$/, '')}/api/admin/${path}`, {
    headers: proofHeaders(client.proof),
    cache: 'no-store',
    // A followed redirect would resend the proof to another address.
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === UNAUTHORIZED_STATUS) throw new UnauthorizedError('The API rejected the proof');
  if (!response.ok) throw new Error(`API ${path} answered ${response.status}`);
  const body: unknown = await response.json();
  if (!guard(body)) throw new Error(`API ${path} answered with an unexpected shape`);
  return body;
}

export const getOverviewStats = (client: ApiClient) => read(client, 'overview', isOverview);
// The API pages in fixed blocks of 50 and ignores pageSize, so cut the requested window out of whole API pages.
const API_PAGE_SIZE = 50;

async function readWindow<Row>(readApiPage: (apiPage: number) => Promise<Page<Row>>, page: number, pageSize: number): Promise<Page<Row>> {
  const start = (page - 1) * pageSize;
  const firstApiPage = Math.floor(start / API_PAGE_SIZE) + 1;
  const lastApiPage = Math.ceil((start + pageSize) / API_PAGE_SIZE);
  const apiPageNumbers = Array.from({ length: lastApiPage - firstApiPage + 1 }, (_, index) => firstApiPage + index);
  const apiPages = await Promise.all(apiPageNumbers.map(readApiPage));
  const rows = apiPages.flatMap((apiPage) => apiPage.rows);
  const offset = start - (firstApiPage - 1) * API_PAGE_SIZE;
  const end = offset + pageSize;
  return { rows: rows.slice(offset, end), hasNext: rows.length > end || apiPages[apiPages.length - 1].hasNext };
}

export const getTransactions = (client: ApiClient, page: number, pageSize: number) =>
  readWindow((apiPage) => read(client, `transactions?page=${apiPage}`, isTransactionPage), page, pageSize);

export const getReferrers = (client: ApiClient, page: number, pageSize: number) =>
  readWindow((apiPage) => read(client, `referrers?page=${apiPage}`, isReferrerPage), page, pageSize);

export interface QueryResult<T> {
  data: T;
  failed: boolean;
  unauthorized: boolean;
}

// Lets pages render with defaults when the API is down. Logs the message only.
export async function tryQuery<T>(query: () => Promise<T>, fallback: T): Promise<QueryResult<T>> {
  try {
    return { data: await query(), failed: false, unauthorized: false };
  } catch (error) {
    if (error instanceof UnauthorizedError) return { data: fallback, failed: true, unauthorized: true };
    console.error('API request failed:', error instanceof Error ? error.message : 'unknown error');
    return { data: fallback, failed: true, unauthorized: false };
  }
}
