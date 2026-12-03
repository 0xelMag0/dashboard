import { DailyVolumeChart } from '@/components/DailyVolumeChart';
import { cell } from '@/lib/format';
import { LoadError } from '@/components/LoadError';
import { getDailyVolume, getOverviewStats, type OverviewData } from '@/lib/api';
import { loadFromApi } from '@/lib/server-api';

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
  const cards = [
    { label: 'Total volume', value: cell(stats.totalVolume) },
    { label: 'Confirmed volume', value: cell(stats.confirmedVolume) },
    { label: 'Total rewards', value: cell(stats.totalRewards) },
    { label: 'Confirmed rewards', value: cell(stats.confirmedRewards) },
    { label: 'Referrers', value: stats.referrers },
    { label: 'Referees', value: stats.referees },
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
