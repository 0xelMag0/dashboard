import { Pager } from '@/components/Pager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TransactionsTable } from '@/components/TransactionsTable';
import { groupThousands, parsePage, parsePageSize } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { EMPTY_OVERVIEW, getTransactions, getOverviewStats, type Cell } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

const MISSING_COUNT = '—';

const countText = (value: Cell | undefined) => (value == null ? MISSING_COUNT : groupThousands(String(value)));

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; pageSize?: string | string[] }> }) {
  const params = await searchParams;
  const page = parsePage(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const [result, statsResult] = await Promise.all([
    loadFromApi((client) => getTransactions(client, page, pageSize), { rows: [], hasNext: false }),
    loadFromApi(getOverviewStats, EMPTY_OVERVIEW),
  ]);
  const { rows, hasNext } = result.data;
  const stats = statsResult.data;
  const cards = [
    { label: 'Transactions', value: countText(stats.transactions) },
    { label: 'Confirmed transactions', value: countText(stats.confirmedTransactions) },
    { label: 'Pending transactions', value: countText(stats.pendingTransactions) },
  ];
  return (
    <>
      {(result.failed || statsResult.failed) && <LoadError />}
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
          <CardTitle>Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionsTable rows={rows} />
          <Pager basePath="/transactions" page={page} pageSize={pageSize} hasNext={hasNext} />
        </CardContent>
      </Card>
    </>
  );
}
