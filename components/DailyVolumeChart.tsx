import { cell, fillMissingDays } from '@/lib/format';
import type { DailyVolume } from '@/lib/api';

const WIDTH = 1000;
const HEIGHT = 240;
const LABEL_SPACE = 20;

export function DailyVolumeChart({ days: rows }: { days: DailyVolume[] }) {
  if (rows.length === 0) return <p className="text-muted-foreground">No data.</p>;

  const days = fillMissingDays(rows);

  const values = days.map((day) => Number(day.volume));
  const max = Math.max(...values, 0);
  const slot = WIDTH / days.length;
  const plotHeight = HEIGHT - LABEL_SPACE;

  return (
    <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Daily volume">
      {days.map((day, index) => {
        const barHeight = max > 0 ? (values[index] / max) * plotHeight : 0;
        return (
          <rect key={day.day} x={index * slot + slot * 0.1} y={plotHeight - barHeight} width={slot * 0.8} height={barHeight}>
            <title>{`${day.day}: ${cell(day.volume)}`}</title>
          </rect>
        );
      })}
      <text x={0} y={HEIGHT - 4}>{days[0].day}</text>
      <text x={WIDTH} y={HEIGHT - 4} textAnchor="end">{days[days.length - 1].day}</text>
    </svg>
  );
}
