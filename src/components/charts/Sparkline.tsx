import { useId } from 'react';
import { pointsForValues, smoothPath } from '../../lib/chart';

interface SparklineProps {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
  baseColor?: string;
}

/** KPI kartlarının köşesindeki minik alan grafiği. */
export function Sparkline({
  values,
  color = '#3F8F68',
  width = 104,
  height = 38,
  baseColor = '#FFFCF5',
}: SparklineProps) {
  const rawId = useId();
  const gradientId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (!values.length) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  const lo = span === 0 ? min - Math.max(Math.abs(min) * 0.05, 1) : min - span * 0.18;
  const hi = span === 0 ? max + Math.max(Math.abs(max) * 0.05, 1) : max + span * 0.18;

  const points = pointsForValues(values, width, height, {
    padX: 4,
    padTop: 6,
    padBottom: 5,
    min: lo,
    max: hi,
  });
  const line = smoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const baseline = height - 2;
  const area = `${line} L ${last.x.toFixed(2)} ${baseline} L ${first.x.toFixed(2)} ${baseline} Z`;

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {points.length > 1 && <path d={area} fill={`url(#${gradientId})`} />}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3.2" fill={color} stroke={baseColor} strokeWidth="1.8" />
    </svg>
  );
}
