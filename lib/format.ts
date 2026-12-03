import type { Cell, DailyVolume } from './api';

const MS_PER_DAY = 86_400_000;
// The API answers 400 above this page.
const LAST_PAGE = 1_000_000;

// Input is sorted ascending 'YYYY-MM-DD'; parsed as UTC so there is no timezone or DST drift.
export function fillMissingDays(rows: Pick<DailyVolume, 'day' | 'volume'>[]): { day: string; volume: Cell }[] {
  if (rows.length === 0) return [];
  const volumeByDay = new Map(rows.map((row) => [row.day, row.volume]));
  const first = Date.parse(rows[0].day);
  const last = Date.parse(rows[rows.length - 1].day);
  // An unparseable day (e.g. NULL timestamp) would yield no bars; show the rows as they came.
  if (Number.isNaN(first) || Number.isNaN(last)) return rows;
  const filled: { day: string; volume: Cell }[] = [];
  for (let time = first; time <= last; time += MS_PER_DAY) {
    const day = new Date(time).toISOString().slice(0, 10);
    filled.push({ day, volume: volumeByDay.get(day) ?? 0 });
  }
  return filled;
}

export function parsePage(value: string | string[] | undefined): number {
  const page = Number(typeof value === 'string' ? value : '');
  return Number.isInteger(page) && page >= 1 && page <= LAST_PAGE ? page : 1;
}

export function shortHex(value: string): string {
  return value.length > 18 ? `${value.slice(0, 8)}…${value.slice(-6)}` : value;
}

export function cell(value: Cell): string {
  return value === null ? '—' : String(value);
}
