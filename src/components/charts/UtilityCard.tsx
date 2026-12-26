import { useId } from 'react';
import { UTILITY_ICONS } from '../icons';
import { pointsForValues, smoothPath } from '../../lib/chart';
import { formatCurrency, formatNumber } from '../../lib/format';
import type { UtilityMeta } from '../../lib/impact';
import type { MonthImpact, UtilityImpact, UtilityKey } from '../../types';

const ICON_INK: Record<UtilityKey, string> = {
  electricity: '#A06A0B',
  water: '#2E7BA1',
  gas: '#B05635',
};

interface UtilityCardProps {
  meta: UtilityMeta;
  totals: UtilityImpact;
  monthly: MonthImpact[];
}

/** Tek bir fatura kaleminin (elektrik / su / doğal gaz) dönem özeti ve çizgi grafiği. */
export function UtilityCard({ meta, totals, monthly }: UtilityCardProps) {
  const rawId = useId();
  const gradientId = `util-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const Icon = UTILITY_ICONS[meta.key];

  if (monthly.length === 0) return null;

  const W = 320;
  const H = 124;
  const padX = 8;
  const padTop = 12;
  const padBottom = 12;

  const usageValues = monthly.map((m) => m.utilities[meta.key].usage);
  const referenceValues = monthly.map((m) => m.utilities[meta.key].reference);
  const allValues = [...usageValues, ...referenceValues];
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const span = max - min;
  const pad = span === 0 ? Math.max(Math.abs(max) * 0.08, 1) : span * 0.1;
  const lo = min - pad;
  const hi = max + pad * 1.1;

  const usagePoints = pointsForValues(usageValues, W, H, {
    padX,
    padTop,
    padBottom,
    min: lo,
    max: hi,
  });
  const referencePoints = pointsForValues(referenceValues, W, H, {
    padX,
    padTop,
    padBottom,
    min: lo,
    max: hi,
  });

  const usagePath = smoothPath(usagePoints);
  const referencePath = smoothPath(referencePoints);
  const first = usagePoints[0];
  const last = usagePoints[usagePoints.length - 1];
  const baseline = H - padBottom;
  const areaPath =
    usagePoints.length > 1
      ? `${usagePath} L ${last.x.toFixed(2)} ${baseline} L ${first.x.toFixed(2)} ${baseline} Z`
      : '';

  const saved = totals.savedUsage;
  const savedAbs = Math.abs(saved);
  const hasDifference = Math.abs(saved) > 0.0001;
  const direction = saved > 0 ? 'daha az' : 'daha fazla';

  const billDiff = totals.savingTl;
  const badgeText =
    billDiff > 0
      ? `${formatCurrency(billDiff)} tasarruf`
      : billDiff < 0
        ? `${formatCurrency(Math.abs(billDiff))} artış`
        : 'Fatura aynı';

  return (
    <article className="utility-card" data-utility={meta.key}>
      <div className="utility-card__head">
        <div className="utility-card__title">
          <span
            className="utility-card__icon"
            style={{ background: meta.soft, color: ICON_INK[meta.key] }}
          >
            <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <div>
            <h3>{meta.label}</h3>
            <p>Tüketim · {meta.unit}</p>
          </div>
        </div>
        <span
          className={`saving-badge${billDiff < 0 ? ' saving-badge--negative' : ''}`}
          title="Referans faturaya göre fark"
        >
          {badgeText}
        </span>
      </div>

      <div className={`utility-card__big${saved < 0 ? ' is-negative' : ''}`}>
        {hasDifference ? (
          <>
            <strong>{formatNumber(savedAbs, 1)}</strong>
            <span>
              {meta.unit} {direction}
            </span>
          </>
        ) : (
          <span className="utility-card__same">Tüketim aynı kaldı</span>
        )}
      </div>
      <p className="utility-card__caption">geçen yılın aynı dönemine göre</p>

      <div className="utility-card__chart">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="utility-card__svg"
          role="img"
          aria-label={`${meta.label} tüketimi. Bu dönem ${formatNumber(
            totals.usage,
            1,
          )} ${meta.unit}, geçen yıl aynı dönem ${formatNumber(totals.reference, 1)} ${
            meta.unit
          }.`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.color} stopOpacity="0.34" />
              <stop offset="100%" stopColor={meta.color} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <line
            x1={padX}
            y1={baseline}
            x2={W - padX}
            y2={baseline}
            stroke="rgba(23,55,42,0.12)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          {referencePoints.length > 1 ? (
            <path
              d={referencePath}
              fill="none"
              stroke="#9AA79E"
              strokeWidth="2"
              strokeDasharray="5 6"
              strokeLinecap="round"
            />
          ) : (
            referencePoints.length === 1 && (
              <>
                <line
                  x1={padX + 18}
                  y1={referencePoints[0].y}
                  x2={W - padX - 18}
                  y2={referencePoints[0].y}
                  stroke="#9AA79E"
                  strokeWidth="2"
                  strokeDasharray="5 6"
                  strokeLinecap="round"
                />
                <circle
                  cx={referencePoints[0].x}
                  cy={referencePoints[0].y}
                  r="3.4"
                  fill="#9AA79E"
                  stroke="#FFFCF5"
                  strokeWidth="1.6"
                />
              </>
            )
          )}

          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

          {usagePoints.length > 1 && (
            <path
              d={usagePath}
              fill="none"
              stroke="#17372A"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          <circle cx={last.x} cy={last.y} r="7.5" fill="#17372A" opacity="0.12" />
          <circle cx={last.x} cy={last.y} r="3.6" fill="#17372A" stroke="#FFFCF5" strokeWidth="1.8" />
        </svg>

        <div className="utility-card__chart-legend" aria-hidden="true">
          <span>
            <i className="legend-line legend-line--solid" />
            Bu dönem
          </span>
          <span>
            <i className="legend-line legend-line--dashed" />
            Geçen yıl
          </span>
        </div>
      </div>

      <dl className="utility-card__stats">
        <div>
          <dt>Bu dönem</dt>
          <dd>
            {formatNumber(totals.usage, 1)} {meta.unit}
          </dd>
        </div>
        <div>
          <dt>Geçen yıl</dt>
          <dd>
            {formatNumber(totals.reference, 1)} {meta.unit}
          </dd>
        </div>
        <div>
          <dt>Bu dönem fatura</dt>
          <dd>{formatCurrency(totals.bill)}</dd>
        </div>
        <div>
          <dt>Geçen yıl fatura</dt>
          <dd>{formatCurrency(totals.referenceBill)}</dd>
        </div>
      </dl>
    </article>
  );
}
