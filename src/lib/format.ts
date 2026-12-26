import { MONTH_NAMES_TR, MONTH_SHORT_TR } from '../../shared/impact.js';

const numberFormatters = new Map<string, Intl.NumberFormat>();

function getFormatter(min: number, max: number): Intl.NumberFormat {
  const key = `${min}:${max}`;
  const cached = numberFormatters.get(key);
  if (cached) return cached;
  const formatter = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  });
  numberFormatters.set(key, formatter);
  return formatter;
}

/** 14280 -> "14.280" */
export function formatNumber(value: number, maximumFractionDigits = 0, minimumFractionDigits = 0): string {
  if (!Number.isFinite(value)) return '0';
  const safeMin = Math.min(minimumFractionDigits, maximumFractionDigits);
  return getFormatter(safeMin, maximumFractionDigits).format(value);
}

/** 4860 -> "₺4.860", -250 -> "-₺250" */
export function formatCurrency(value: number, maximumFractionDigits = 0): string {
  if (!Number.isFinite(value)) return '₺0';
  const sign = value < 0 ? '-' : '';
  const rounded = Math.abs(value) < 0.5 ? 0 : Math.abs(value);
  return `${sign}₺${formatNumber(rounded, maximumFractionDigits, 0)}`;
}

/** 14280 kg -> "14,3 ton" */
export function formatWeight(kg: number): string {
  if (!Number.isFinite(kg)) return '0 kg';
  if (Math.abs(kg) >= 1000) return `${formatNumber(kg / 1000, 1)} ton`;
  return `${formatNumber(kg, 0)} kg`;
}

/** 28400 kg -> "28,4 ton" — karbon için de aynı okunaklı ölçek */
export function formatTon(kg: number): string {
  if (!Number.isFinite(kg)) return '0 ton';
  if (Math.abs(kg) >= 1000) return `${formatNumber(kg / 1000, 1)} ton`;
  return `${formatNumber(kg, 0)} kg`;
}

export function parseMonth(key: string): { year: number; monthIndex: number } {
  const [yearRaw, monthRaw] = String(key).split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { year: 2026, monthIndex: 0 };
  }
  return { year, monthIndex: month - 1 };
}

/** "2026-11" -> "Kasım 2026" */
export function formatMonthLong(key: string): string {
  const { year, monthIndex } = parseMonth(key);
  return `${MONTH_NAMES_TR[monthIndex]} ${year}`;
}

/** "2026-11" -> "Kas" */
export function formatMonthShort(key: string): string {
  const { monthIndex } = parseMonth(key);
  return MONTH_SHORT_TR[monthIndex];
}

/** "2026-11" -> "26" */
export function formatMonthYearShort(key: string): string {
  const { year } = parseMonth(key);
  return `’${String(year).slice(-2)}`;
}

/** ISO zaman damgası -> "3 Aralık 2026" */
export function formatDateLong(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

/** "2026-11" -> "2026-12" (sonraki ay) */
export function nextMonthKey(key: string): string {
  const { year, monthIndex } = parseMonth(key);
  const d = new Date(Date.UTC(year, monthIndex + 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Bir ay listesinin okunaklı dönem etiketi */
export function formatPeriod(months: string[]): string {
  if (months.length === 0) return '';
  if (months.length === 1) return formatMonthLong(months[0]);
  return `${formatMonthLong(months[0])} – ${formatMonthLong(months[months.length - 1])}`;
}

/** "2026-11" -> "Kasım 2026" (uzun yıl bilinçli) */
export function formatMonthTitle(key: string): string {
  return formatMonthLong(key);
}
