import { useEffect, useState, type CSSProperties } from 'react';
import { niceMax } from '../../lib/chart';
import {
  formatMonthLong,
  formatMonthShort,
  formatMonthYearShort,
  formatNumber,
} from '../../lib/format';
import { MATERIALS } from '../../lib/impact';
import type { MonthImpact } from '../../types';

interface StackedBarChartProps {
  monthly: MonthImpact[];
}

/** İpucu balonu ve mobil detay kartının ortak içeriği. */
function Breakdown({ item }: { item: MonthImpact }) {
  return (
    <>
      <span className="chart-tooltip__head">
        <span className="chart-tooltip__title">{formatMonthLong(item.month)}</span>
        <strong>{formatNumber(item.totalWasteKg)} kg</strong>
      </span>
      <span className="chart-tooltip__rows">
        {MATERIALS.map((mat) => (
          <span className="chart-tooltip__row" key={mat.key}>
            <i style={{ background: mat.color }} />
            <span>{mat.label}</span>
            <b>{formatNumber(item.byMaterial[mat.key])} kg</b>
          </span>
        ))}
      </span>
    </>
  );
}

/** Aylık geri dönüşümü atık türüne göre yığan, ipucu balonlu sütun grafik. */
export function StackedBarChart({ monthly }: StackedBarChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);
  const activeIndex = hoverIndex ?? pinnedIndex;
  const rangeKey = monthly.map((m) => m.month).join('|');

  useEffect(() => {
    setHoverIndex(null);
    setPinnedIndex(null);
  }, [rangeKey]);

  useEffect(() => {
    if (pinnedIndex === null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPinnedIndex(null);
        setHoverIndex(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pinnedIndex]);

  if (monthly.length === 0) return null;

  const activeItem = activeIndex !== null ? (monthly[activeIndex] ?? null) : null;
  const maxTotal = Math.max(...monthly.map((m) => m.totalWasteKg), 1);
  const yMax = niceMax(maxTotal * 1.04);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * yMax);
  const tickDigits = ticks.some((t) => !Number.isInteger(t)) ? 1 : 0;

  return (
    <div className="stacked-chart">
      <div className="stacked-chart__legend" aria-label="Atık türleri">
        {MATERIALS.map((mat) => (
          <span className="legend-item" key={mat.key}>
            <i style={{ background: mat.color }} />
            {mat.label}
          </span>
        ))}
      </div>

      <div className="stacked-chart__body">
        <div className="stacked-chart__yaxis" aria-hidden="true">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="stacked-chart__tick"
              style={{ bottom: `${(tick / yMax) * 100}%` }}
            >
              {formatNumber(tick, tickDigits)}
            </span>
          ))}
        </div>

        <div className="stacked-chart__main">
          <div className="stacked-chart__area">
            <div className="stacked-chart__grid" aria-hidden="true">
              {ticks.map((tick) => (
                <span key={tick} style={{ bottom: `${(tick / yMax) * 100}%` }} />
              ))}
            </div>

            <div className="stacked-chart__bars" key={rangeKey} onMouseLeave={() => setHoverIndex(null)}>
              {monthly.map((item, index) => {
                const active = activeIndex === index;
                const edgeClass =
                  index === 0
                    ? ' chart-tooltip--start'
                    : index === monthly.length - 1
                      ? ' chart-tooltip--end'
                      : '';
                const breakdown = MATERIALS.map(
                  (mat) => `${mat.label} ${formatNumber(item.byMaterial[mat.key])} kg`,
                ).join(', ');
                const topIndex = MATERIALS.reduce(
                  (last, mat, matIndex) => (item.byMaterial[mat.key] > 0 ? matIndex : last),
                  0,
                );

                return (
                  <button
                    key={item.month}
                    type="button"
                    className={`bar-col${active ? ' is-active' : ''}`}
                    style={{ '--bar-h': `${(item.totalWasteKg / yMax) * 100}%` } as CSSProperties}
                    aria-label={`${formatMonthLong(item.month)}: toplam ${formatNumber(item.totalWasteKg)} kg. ${breakdown}`}
                    aria-pressed={pinnedIndex === index}
                    onMouseEnter={() => setHoverIndex(index)}
                    onFocus={() => setHoverIndex(index)}
                    onBlur={() => setHoverIndex((prev) => (prev === index ? null : prev))}
                    onClick={() => {
                      if (pinnedIndex === index) {
                        setPinnedIndex(null);
                        setHoverIndex(null);
                      } else {
                        setPinnedIndex(index);
                      }
                    }}
                  >
                    <span
                      className="bar-col__stack"
                      style={{ animationDelay: `${Math.min(index * 38, 440)}ms` }}
                    >
                      {MATERIALS.map((mat, matIndex) => (
                        <span
                          key={mat.key}
                          className={`bar-seg${matIndex === topIndex ? ' bar-seg--top' : ''}`}
                          style={{
                            height: `${(item.byMaterial[mat.key] / yMax) * 100}%`,
                            background: mat.color,
                          }}
                        />
                      ))}
                    </span>

                    {active && (
                      <span className={`chart-tooltip${edgeClass}`} role="tooltip">
                        <Breakdown item={item} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="stacked-chart__labels" aria-hidden="true">
            {monthly.map((item, index) => (
              <span
                key={item.month}
                className={`bar-label${activeIndex === index ? ' is-active' : ''}`}
              >
                <span className="bar-label__month">{formatMonthShort(item.month)}</span>
                <span className="bar-label__year">{formatMonthYearShort(item.month)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {activeItem && (
        <div className="chart-detail" aria-live="polite">
          <Breakdown item={activeItem} />
        </div>
      )}
    </div>
  );
}
