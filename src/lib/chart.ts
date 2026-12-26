export interface Point {
  x: number;
  y: number;
}

/** Noktaları yumuşak bir SVG eğrisine dönüştürür (Catmull-Rom benzeri). */
export function smoothPath(points: Point[], tension = 0.2): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

/** Grafik ekseni için "yuvarlak" bir üst sınır hesaplar. */
export function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  let niceFraction: number;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 1.2) niceFraction = 1.2;
  else if (fraction <= 1.5) niceFraction = 1.5;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 2.5) niceFraction = 2.5;
  else if (fraction <= 3) niceFraction = 3;
  else if (fraction <= 4) niceFraction = 4;
  else if (fraction <= 5) niceFraction = 5;
  else if (fraction <= 6) niceFraction = 6;
  else if (fraction <= 8) niceFraction = 8;
  else niceFraction = 10;
  return niceFraction * 10 ** exponent;
}

/** Sparkline için değerleri verilen kutuya yerleştirir. */
export function pointsForValues(
  values: number[],
  width: number,
  height: number,
  options: { padX?: number; padTop?: number; padBottom?: number; min?: number; max?: number } = {},
): Point[] {
  const { padX = 4, padTop = 5, padBottom = 5 } = options;
  if (values.length === 0) return [];
  const min = options.min ?? Math.min(...values);
  const max = options.max ?? Math.max(...values);
  const span = max - min || Math.abs(max) || 1;
  const innerW = Math.max(1, width - padX * 2);
  const innerH = Math.max(1, height - padTop - padBottom);
  return values.map((v, i) => ({
    x: values.length === 1 ? width / 2 : padX + (i / (values.length - 1)) * innerW,
    y: height - padBottom - ((v - min) / span) * innerH,
  }));
}
