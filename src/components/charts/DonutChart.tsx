import { useState } from 'react';
import { formatNumber } from '../../lib/format';
import { MATERIAL_BY_KEY, MATERIALS } from '../../lib/impact';
import type { MaterialKey } from '../../types';

interface DonutChartProps {
  byMaterial: Record<MaterialKey, number>;
  materialPct: Record<MaterialKey, number>;
  totalWasteKg: number;
  monthCount: number;
}

/** Atık türlerinin dağılımını gösteren halka grafik + etkileşimli açıklama listesi. */
export function DonutChart({ byMaterial, materialPct, totalWasteKg, monthCount }: DonutChartProps) {
  const [active, setActive] = useState<MaterialKey | null>(null);
  const activeMeta = active ? MATERIAL_BY_KEY[active] : null;

  const segments: Array<{ key: MaterialKey; color: string; dash: number; offset: number }> = [];
  const visibleCount = MATERIALS.filter((mat) => (byMaterial[mat.key] ?? 0) > 0).length;
  const gap = visibleCount > 1 ? 0.9 : 0;
  let cursor = 0;
  for (const mat of MATERIALS) {
    const pct = totalWasteKg > 0 ? materialPct[mat.key] ?? 0 : 0;
    if (pct > 0) {
      const dash = Math.max(pct - gap, 0.15);
      segments.push({ key: mat.key, color: mat.color, dash, offset: cursor + gap / 2 });
    }
    cursor += pct;
  }

  return (
    <div className="donut-wrap">
      <div className="donut-chart">
        <svg
          className="donut-chart__svg"
          viewBox="0 0 220 220"
          role="img"
          aria-label={`Atık dağılımı: ${MATERIALS.map(
            (mat) =>
              `${mat.label} %${formatNumber(materialPct[mat.key] ?? 0, 1)}`,
          ).join(', ')}`}
        >
          <circle cx="110" cy="110" r="82" fill="none" stroke="#EEE6D6" strokeWidth="30" />
          {segments.map((segment) => (
            <circle
              key={segment.key}
              className={`donut-chart__seg${active && active !== segment.key ? ' is-dim' : ''}`}
              cx="110"
              cy="110"
              r="82"
              fill="none"
              stroke={segment.color}
              strokeWidth={active === segment.key ? 35 : 30}
              pathLength={100}
              strokeDasharray={`${segment.dash} ${100 - segment.dash}`}
              strokeDashoffset={-segment.offset}
              transform="rotate(-90 110 110)"
              onMouseEnter={() => setActive(segment.key)}
              onMouseLeave={() => setActive(null)}
            />
          ))}
        </svg>

        <div className="donut-chart__center" aria-hidden="true">
          {activeMeta ? (
            <>
              <span className="donut-chart__label">{activeMeta.label}</span>
              <strong>{formatNumber(byMaterial[activeMeta.key] ?? 0)}</strong>
              <span className="donut-chart__sub">
                kg · %{formatNumber(materialPct[activeMeta.key] ?? 0, 1)}
              </span>
            </>
          ) : (
            <>
              <span className="donut-chart__label">Toplam atık</span>
              <strong>{formatNumber(totalWasteKg)}</strong>
              <span className="donut-chart__sub">kg · {monthCount} ay</span>
            </>
          )}
        </div>
      </div>

      <ul className="donut-legend">
        {MATERIALS.map((mat) => {
          const kg = byMaterial[mat.key] ?? 0;
          const pct = materialPct[mat.key] ?? 0;
          const isActive = active === mat.key;
          return (
            <li
              key={mat.key}
              className={`donut-legend__item${isActive ? ' is-active' : ''}${
                active && !isActive ? ' is-dim' : ''
              }`}
              tabIndex={0}
              onMouseEnter={() => setActive(mat.key)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(mat.key)}
              onBlur={() => setActive((prev) => (prev === mat.key ? null : prev))}
            >
              <span className="donut-legend__dot" style={{ background: mat.color }} />
              <span className="donut-legend__name">{mat.label}</span>
              <span className="donut-legend__kg">{formatNumber(kg)} kg</span>
              <span className="donut-legend__pct">%{formatNumber(pct, 1)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
