import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cell, shortHex, withSymbol } from '@/lib/format';
import type { TransactionRow } from '@/lib/api';

const COLUMNS = ['Referee', 'Status', 'Hash', 'Amount', 'Volume', 'Tier', 'Rewards', 'Token', 'Time', 'Referrer'];

export function TransactionsTable({ rows }: { rows: TransactionRow[] }) {
  return (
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
            <TableCell title={row.referee}>{shortHex(row.referee)}</TableCell>
            <TableCell>
              <Badge className={row.status === 'PENDING' ? 'text-muted-foreground' : undefined}>{row.status}</Badge>
            </TableCell>
            <TableCell title={row.hash}>
              <a
                href={`https://optimistic.etherscan.io/tx/${row.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {shortHex(row.hash)}
              </a>
            </TableCell>
            <TableCell>{cell(row.amount)}</TableCell>
            <TableCell>{row.volume === null ? '—' : withSymbol(String(row.volume), '$')}</TableCell>
            <TableCell>{cell(row.tier)}</TableCell>
            <TableCell>{cell(row.rewards)}</TableCell>
            <TableCell>{cell(row.tokenFrom)}</TableCell>
            <TableCell>{row.time}</TableCell>
            <TableCell title={row.referrer}>{shortHex(row.referrer)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
