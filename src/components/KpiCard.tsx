import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { Sparkline } from './charts/Sparkline';

interface KpiCardProps {
  label: string;
  value: string;
  unit: string;
  icon: LucideIcon;
  accent: 'green' | 'amber' | 'blue' | 'coral';
  variant?: 'plain' | 'feature';
  deltaPct: number | null;
  deltaNote?: string;
  series: number[];
  sparkColor: string;
}

/** Etki panosunun üst sırasındaki özet kartı. */
export function KpiCard({
  label,
  value,
  unit,
  icon: Icon,
  accent,
  variant = 'plain',
  deltaPct,
  deltaNote = 'önceki döneme göre',
  series,
  sparkColor,
}: KpiCardProps) {
  const feature = variant === 'feature';
  const rounded = deltaPct === null ? null : Math.round(deltaPct);
  const direction =
    rounded === null || rounded === 0 ? 'neutral' : rounded > 0 ? 'up' : 'down';
  const DeltaIcon = direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus;

  return (
    <article
      className={`kpi-card kpi-card--${accent}${feature ? ' kpi-card--feature' : ''}`}
    >
      <div className="kpi-card__head">
        <span className="kpi-card__icon">
          <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <h3 className="kpi-card__label">{label}</h3>
      </div>

      <div className="kpi-card__value">
        <strong>{value}</strong>
        <span>{unit}</span>
      </div>

      <div className="kpi-card__foot">
        <div className="kpi-card__delta-wrap">
          {rounded === null ? (
            <span className="kpi-delta kpi-delta--neutral">Dönem toplamı</span>
          ) : (
            <>
              <span className={`kpi-delta kpi-delta--${direction}`}>
                <DeltaIcon size={14} strokeWidth={2.5} aria-hidden="true" />
                {rounded === 0 ? '%0' : `%${Math.abs(rounded)}`}
              </span>
              <span className="kpi-card__delta-note">
                {rounded === 0 ? 'değişim yok' : deltaNote}
              </span>
            </>
          )}
        </div>
        <Sparkline
          values={series}
          color={sparkColor}
          baseColor={feature ? '#17372A' : '#FFFCF5'}
        />
      </div>
    </article>
  );
}
