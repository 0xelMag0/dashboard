import { Pager } from '@/components/Pager';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cell, parsePage, parsePageSize, shortHex } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { getTransactions } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

const COLUMNS = ['Time', 'Hash', 'Referrer', 'Referee', 'Token', 'Amount', 'Volume', 'Tier', 'Rewards', 'Status'];

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[]; pageSize?: string | string[] }> }) {
  const params = await searchParams;
  const page = parsePage(params.page);
  const pageSize = parsePageSize(params.pageSize);
  const result = await loadFromApi((client) => getTransactions(client, page, pageSize), { rows: [], hasNext: false });
  const { rows, hasNext } = result.data;
  return (
    <>
      {result.failed && <LoadError />}
      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((column) => (
                  <TableHead key={column}>{column}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.hash}>
                  <TableCell>{row.time}</TableCell>
                  <TableCell title={row.hash}>{shortHex(row.hash)}</TableCell>
                  <TableCell title={row.referrer}>{shortHex(row.referrer)}</TableCell>
                  <TableCell title={row.referee}>{shortHex(row.referee)}</TableCell>
                  <TableCell>{cell(row.tokenFrom)}</TableCell>
                  <TableCell>{cell(row.amount)}</TableCell>
                  <TableCell>{cell(row.volume)}</TableCell>
                  <TableCell>{cell(row.tier)}</TableCell>
                  <TableCell>{cell(row.rewards)}</TableCell>
                  <TableCell>
                    <Badge className={row.status === 'PENDING' ? 'text-muted-foreground' : undefined}>
                      {row.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager basePath="/transactions" page={page} pageSize={pageSize} hasNext={hasNext} />
        </CardContent>
      </Card>
    </>
  );
}
