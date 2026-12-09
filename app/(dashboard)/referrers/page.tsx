import { Pager } from '@/components/Pager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { REWARDS_DIVISOR, REWARDS_SYMBOL, cell, groupThousands, parsePage, parsePageSize } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { EMPTY_OVERVIEW, getOverviewStats, getReferrers } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

export default async function ReferrersPage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; pageSize?: string | string[] }> }) {
  const params = await searchParams;
  const page = parsePage(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const [overview, result] = await Promise.all([
    loadFromApi(getOverviewStats, EMPTY_OVERVIEW),
    loadFromApi((client) => getReferrers(client, page, pageSize), { rows: [], hasNext: false }),
  ]);
  const { rows, hasNext } = result.data;
  const stats = overview.data;
  const cards = [
    { label: 'Referrers', value: groupThousands(stats.referrers) },
    { label: 'Referees', value: groupThousands(stats.referees) },
    { label: 'Confirmed rewards', value: `${groupThousands(stats.confirmedRewards, REWARDS_DIVISOR)} ${REWARDS_SYMBOL}` },
  ];
  return (
    <>
      {(overview.failed || result.failed) && <LoadError />}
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
          <CardTitle>Referrers</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Address</TableHead>
                <TableHead>Cumulative volume</TableHead>
                <TableHead>Earned rewards</TableHead>
                <TableHead>Earned OP</TableHead>
                <TableHead>Claimed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.eoaAddress}>
                  <TableCell>{row.eoaAddress}</TableCell>
                  <TableCell>{cell(row.cumulativeVolume)}</TableCell>
                  <TableCell>{cell(row.earnedRewards)}</TableCell>
                  <TableCell>{row.earnedRewards === null ? '—' : groupThousands(String(row.earnedRewards), REWARDS_DIVISOR)}</TableCell>
                  <TableCell>{Number(row.hasClaimedFunds) ? 'Yes' : 'No'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager basePath="/referrers" page={page} pageSize={pageSize} hasNext={hasNext} />
        </CardContent>
      </Card>
    </>
  );
}
