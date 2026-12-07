import type { Cell } from './api';

// Rewards arrive in raw units; this many make one OP token.
export const REWARDS_DIVISOR = 33;
export const REWARDS_SYMBOL = '$OP';
// The API answers 400 above page 1,000,000; 500,000 × 100 rows ends exactly there.
const LAST_PAGE = 500_000;

export function parsePage(value: string | string[] | undefined): number {
  const page = Number(typeof value === 'string' ? value : '');
  return Number.isInteger(page) && page >= 1 && page <= LAST_PAGE ? page : 1;
}

export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 10;

export function parsePageSize(value: string | string[] | undefined): number {
  // Compare text, not Number(value): '1e2' and '25.0' would otherwise pass as 100 and 25.
  return PAGE_SIZES.find((allowed) => String(allowed) === value) ?? DEFAULT_PAGE_SIZE;
}

export function shortHex(value: string): string {
  return value.length > 18 ? `${value.slice(0, 8)}…${value.slice(-6)}` : value;
}

export function cell(value: Cell): string {
  return value === null ? '—' : String(value);
}

// shortcut: Number loses precision above 2^53, upgrade to BigInt math if the API sends raw wei.
export function groupThousands(value: string, divisor = 1): string {
  const number = Number(value) / divisor;
  return Number.isFinite(number) ? number.toLocaleString('en-US', { maximumFractionDigits: 2 }) : value;
}

export function withSymbol(value: string, symbol: string, divisor = 1): string {
  const grouped = groupThousands(value, divisor);
  return Number.isFinite(Number(value)) ? `${symbol}${grouped}` : grouped;
}
