import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { TransactionsTable } from '@/components/TransactionsTable';
import { REWARDS_DIVISOR, REWARDS_SYMBOL, groupThousands, withSymbol } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { EMPTY_OVERVIEW, getOverviewStats, getTransactions } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

const DEFAULT_TRANSACTIONS = '0 (No info)';
const REWARDS_BUDGET = 90_000;
// 1% of confirmed volume.
const ESTIMATED_EARNED_DIVISOR = 100;

const RECENT_SIZES = [5, 10] as const;
const DEFAULT_RECENT_SIZE = 5;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ recent?: string | string[] }> }) {
  const { recent } = await searchParams;
  // Compare text, not Number(recent), so '5.0' or '1e1' fall back to the default.
  const recentSize = RECENT_SIZES.find((size) => String(size) === recent) ?? DEFAULT_RECENT_SIZE;
  const [overview, recentTransactions] = await Promise.all([
    loadFromApi(getOverviewStats, EMPTY_OVERVIEW),
    loadFromApi((client) => getTransactions(client, 1, recentSize), { rows: [], hasNext: false }),
  ]);
  const stats = overview.data;
  const confirmedRewards = Number(stats.confirmedRewards) / REWARDS_DIVISOR;
  const remainingRewards = REWARDS_BUDGET - confirmedRewards;
  // Three cards per row: volume, then rewards, then the counts.
  const cards = [
    { label: 'Total volume', value: withSymbol(stats.totalVolume, '$') },
    { label: 'Confirmed volume', value: withSymbol(stats.confirmedVolume, '$') },
    { label: 'Estimated earned amount', value: withSymbol(stats.confirmedVolume, '$', ESTIMATED_EARNED_DIVISOR) },
    { label: 'Total rewards', value: `${groupThousands(stats.totalRewards, REWARDS_DIVISOR)} ${REWARDS_SYMBOL}` },
    { label: 'Confirmed rewards', value: `${groupThousands(stats.confirmedRewards, REWARDS_DIVISOR)} ${REWARDS_SYMBOL}` },
    {
      label: 'Remaining rewards',
      value: Number.isFinite(remainingRewards) ? `${groupThousands(String(remainingRewards))} ${REWARDS_SYMBOL}` : '—',
    },
    { label: 'Transactions', value: groupThousands(String(stats.transactions ?? DEFAULT_TRANSACTIONS)) },
    { label: 'Referees', value: groupThousands(stats.referees) },
    { label: 'Referrers', value: groupThousands(stats.referrers) },
  ];
  return (
    <>
      {(overview.failed || recentTransactions.failed) && <LoadError />}
      <section className="grid gap-6 md:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <div className="text-xs font-medium text-muted-foreground">{card.label}</div>
            </CardHeader>
            <CardContent className="text-[40px] leading-[1.1] font-bold break-words text-primary">{card.value}</CardContent>
          </Card>
        ))}
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Latest transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionsTable rows={recentTransactions.data.rows} />
          <nav aria-label="Latest transactions count" className="mt-4 flex items-center gap-2 text-muted-foreground">
            Rows:
            {RECENT_SIZES.map((size) => (
              <Button key={size} asChild variant={size === recentSize ? 'secondary' : 'ghost'} size="sm">
                <Link href={`/?recent=${size}`} aria-current={size === recentSize ? 'true' : undefined}>
                  {size}
                </Link>
              </Button>
            ))}
          </nav>
        </CardContent>
      </Card>
    </>
  );
}
