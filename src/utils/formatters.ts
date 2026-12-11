import { CurrencyCode } from '../types/report';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  INR: { symbol: '₹', label: 'INR (₹) — Indian Rupee', locale: 'en-IN' },
  USD: { symbol: '$', label: 'USD ($) — US Dollar', locale: 'en-US' },
  AED: { symbol: 'AED ', label: 'AED — UAE Dirham', locale: 'en-AE' },
  GBP: { symbol: '£', label: 'GBP (£) — British Pound', locale: 'en-GB' },
  EUR: { symbol: '€', label: 'EUR (€) — Euro', locale: 'en-IE' },
};

export function formatCurrency(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR',
  decimals = 0
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  const meta = CURRENCY_META[currency] || CURRENCY_META.INR;
  const formattedNumber = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  return `${meta.symbol}${formattedNumber}`;
}

export function formatCurrencyPrecise(
  value: number | null | undefined,
  currency: CurrencyCode = 'INR'
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  const hasCents = Math.abs(value - Math.round(value)) > 0.004;
  return formatCurrency(value, currency, hasCents ? 2 : 0);
}

export function formatNumber(
  value: number | null | undefined,
  currencyLocale: CurrencyCode = 'INR',
  decimals = 0
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  const locale = CURRENCY_META[currencyLocale]?.locale || 'en-IN';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatRoas(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  return `${value.toFixed(2)}x`;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  return `${value.toFixed(2)}%`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateRangeLabel(dates: string[]): string {
  if (dates.length === 0) return 'No dates';
  const sorted = [...dates].sort();
  if (sorted.length === 1) return formatDisplayDate(sorted[0]);
  return `${formatDisplayDate(sorted[0])} – ${formatDisplayDate(sorted[sorted.length - 1])}`;
}
