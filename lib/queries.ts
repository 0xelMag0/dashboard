import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';

export const PAGE_SIZE = 50;

// DECIMAL/BIGINT columns come back as strings and are shown as-is; units are unknown.
export type Cell = string | number | null;

export interface OverviewStats extends RowDataPacket {
  totalVolume: Cell;
  confirmedVolume: Cell;
  totalRewards: Cell;
  confirmedRewards: Cell;
  referees: number;
}

export interface OverviewData {
  totalVolume: Cell;
  confirmedVolume: Cell;
  totalRewards: Cell;
  confirmedRewards: Cell;
  referees: number;
  referrers: number;
}

export interface DailyVolume extends RowDataPacket {
  day: string;
  volume: Cell;
}

export interface ReferrerRow extends RowDataPacket {
  eoaAddress: string;
  cumulativeVolume: Cell;
  earnedRewards: Cell;
  hasClaimedFunds: number | null;
}

export interface TransactionRow extends RowDataPacket {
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

declare global {
  var metadexaPool: Pool | undefined;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

// Cached on globalThis so dev hot reloads do not open extra connections.
function getPool(): Pool {
  globalThis.metadexaPool ??= mysql.createPool({
    host: requireEnv('DB_HOST'),
    port: Number(requireEnv('DB_PORT')),
    user: requireEnv('DB_USER'),
    password: requireEnv('DB_PASSWORD'),
    database: requireEnv('DB_NAME'),
    connectionLimit: 2,
    dateStrings: true,
  });
  return globalThis.metadexaPool;
}

export async function getOverviewStats(): Promise<OverviewData> {
  const pool = getPool();
  const [[[stats]], [[referrerCount]]] = await Promise.all([
    pool.query<OverviewStats[]>(
      `SELECT
         COALESCE(SUM(volume), 0) AS totalVolume,
         COALESCE(SUM(CASE WHEN status = 'CONFIRMED' THEN volume END), 0) AS confirmedVolume,
         COALESCE(SUM(rewards), 0) AS totalRewards,
         COALESCE(SUM(CASE WHEN status = 'CONFIRMED' THEN rewards END), 0) AS confirmedRewards,
         COUNT(DISTINCT \`from\`) AS referees
       FROM \`transaction\``,
    ),
    pool.query<(RowDataPacket & { total: number })[]>(
      'SELECT COUNT(DISTINCT eoaAddress) AS total FROM referrer',
    ),
  ]);
  return {
    totalVolume: stats.totalVolume,
    confirmedVolume: stats.confirmedVolume,
    totalRewards: stats.totalRewards,
    confirmedRewards: stats.confirmedRewards,
    referees: stats.referees,
    referrers: referrerCount.total,
  };
}

export async function getDailyVolume(): Promise<DailyVolume[]> {
  const [rows] = await getPool().query<DailyVolume[]>(
    `SELECT DATE_FORMAT(DATE(\`timestamp\`), '%Y-%m-%d') AS day, SUM(volume) AS volume
     FROM \`transaction\`
     GROUP BY day
     ORDER BY day`,
  );
  return rows;
}

// Fetches one extra row to learn whether a next page exists, avoiding a COUNT query.
function toPage<Row>(rows: Row[]): Page<Row> {
  return { rows: rows.slice(0, PAGE_SIZE), hasNext: rows.length > PAGE_SIZE };
}

export async function getReferrers(page: number): Promise<Page<ReferrerRow>> {
  const [rows] = await getPool().query<ReferrerRow[]>(
    `SELECT eoaAddress, cumulativeVolume, earnedRewards, hasClaimedFunds + 0 AS hasClaimedFunds
     FROM referrer
     ORDER BY cumulativeVolume DESC, eoaAddress
     LIMIT ? OFFSET ?`,
    [PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  return toPage(rows);
}

export async function getTransactions(page: number): Promise<Page<TransactionRow>> {
  const [rows] = await getPool().query<TransactionRow[]>(
    `SELECT \`timestamp\` AS time, transaction_hash AS hash, referrer, \`from\` AS referee,
            tokenFrom, amount, volume, tier, rewards, status
     FROM \`transaction\`
     ORDER BY \`timestamp\` DESC, transaction_hash
     LIMIT ? OFFSET ?`,
    [PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  return toPage(rows);
}

// Lets pages render with defaults when the database is unreachable. Logs the message only.
export async function tryQuery<T>(query: () => Promise<T>, fallback: T): Promise<{ data: T; failed: boolean }> {
  try {
    return { data: await query(), failed: false };
  } catch (error) {
    console.error('Database query failed:', error instanceof Error ? error.message : 'unknown error');
    return { data: fallback, failed: true };
  }
}
