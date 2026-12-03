import { Pager } from '@/components/Pager';
import { cell, parsePage } from '@/lib/format';
import { DbError } from '@/components/DbError';
import { getReferrers, tryQuery } from '@/lib/queries';

export default async function ReferrersPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = parsePage((await searchParams).page);
  const result = await tryQuery(() => getReferrers(page), { rows: [], hasNext: false });
  const { rows, hasNext } = result.data;
  return (
    <>
      {result.failed && <DbError />}
      <section className="card">
        <h2 className="card-title">Referrers</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Address</th>
                <th>Cumulative volume</th>
                <th>Earned rewards</th>
                <th>Claimed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.eoaAddress}>
                  <td>{row.eoaAddress}</td>
                  <td>{cell(row.cumulativeVolume)}</td>
                  <td>{cell(row.earnedRewards)}</td>
                  <td>{row.hasClaimedFunds ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager basePath="/referrers" page={page} hasNext={hasNext} />
      </section>
    </>
  );
}
