import { Pager } from '@/components/Pager';
import { cell, parsePage, shortHex } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { getTransactions } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = parsePage((await searchParams).page);
  const result = await loadFromApi((client) => getTransactions(client, page), { rows: [], hasNext: false });
  const { rows, hasNext } = result.data;
  return (
    <>
      {result.failed && <LoadError />}
      <section className="card">
        <h2 className="card-title">Transactions</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Hash</th>
                <th>Referrer</th>
                <th>Referee</th>
                <th>Token</th>
                <th>Amount</th>
                <th>Volume</th>
                <th>Tier</th>
                <th>Rewards</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.hash}>
                  <td>{row.time}</td>
                  <td title={row.hash}>{shortHex(row.hash)}</td>
                  <td title={row.referrer}>{shortHex(row.referrer)}</td>
                  <td title={row.referee}>{shortHex(row.referee)}</td>
                  <td>{cell(row.tokenFrom)}</td>
                  <td>{cell(row.amount)}</td>
                  <td>{cell(row.volume)}</td>
                  <td>{cell(row.tier)}</td>
                  <td>{cell(row.rewards)}</td>
                  <td>
                    <span className={row.status === 'PENDING' ? 'pill pill-pending' : 'pill'}>{row.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager basePath="/transactions" page={page} hasNext={hasNext} />
      </section>
    </>
  );
}
