import { DailyVolumeChart } from '@/components/DailyVolumeChart';
import { groupThousands, withSymbol } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { getDailyVolume, getOverviewStats, type OverviewData } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

const REWARDS_DIVISOR = 33;
const REWARDS_SYMBOL = '$OP';
const DEFAULT_TRANSACTIONS = '0 (No info)';
const REWARDS_BUDGET = 90_000;
// 1% of confirmed volume.
const ESTIMATED_EARNED_DIVISOR = 100;

const EMPTY_OVERVIEW: OverviewData = {
  totalVolume: '0',
  confirmedVolume: '0',
  totalRewards: '0',
  confirmedRewards: '0',
  referees: '0',
  referrers: '0',
};

export default async function OverviewPage() {
  const [overview, daily] = await Promise.all([
    loadFromApi(getOverviewStats, EMPTY_OVERVIEW),
    loadFromApi(getDailyVolume, []),
  ]);
  const stats = overview.data;
  const days = daily.data;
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
    { label: 'Referrers', value: groupThousands(stats.referrers) },
    { label: 'Referees', value: groupThousands(stats.referees) },
    { label: 'Transactions', value: groupThousands(String(stats.transactions ?? DEFAULT_TRANSACTIONS)) },
  ];
  return (
    <>
      {(overview.failed || daily.failed) && <LoadError />}
      <section className="stats">
        {cards.map((card) => (
          <div className="card" key={card.label}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </section>
      <section className="card">
        <h2 className="card-title">Daily volume</h2>
        <DailyVolumeChart days={days} />
      </section>
    </>
  );
}
