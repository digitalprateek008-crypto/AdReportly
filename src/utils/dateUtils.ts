import { DateFilterPreset } from '../types/report';

export function getTodayInTimeZone(timeZone = 'Asia/Kolkata'): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()); // YYYY-MM-DD
}

export function addDaysToIso(isoDate: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayInTimeZone(timeZone = 'Asia/Kolkata'): string {
  const today = getTodayInTimeZone(timeZone);
  return addDaysToIso(today, -1);
}

export function resolveDateRangeForPreset(
  preset: DateFilterPreset,
  customStart: string,
  customEnd: string,
  availableDates: string[],
  timeZone = 'Asia/Kolkata'
): { start: string; end: string } | null {
  const today = getTodayInTimeZone(timeZone);
  switch (preset) {
    case 'yesterday': {
      const y = addDaysToIso(today, -1);
      return { start: y, end: y };
    }
    case 'today': {
      return { start: today, end: today };
    }
    case 'last7days': {
      const end = addDaysToIso(today, -1);
      const start = addDaysToIso(end, -6);
      return { start, end };
    }
    case 'last30days': {
      const end = addDaysToIso(today, -1);
      const start = addDaysToIso(end, -29);
      return { start, end };
    }
    case 'custom': {
      if (!customStart && !customEnd) return null;
      const start = customStart || customEnd;
      const end = customEnd || customStart;
      return start <= end ? { start, end } : { start: end, end: start };
    }
    case 'all_in_file': {
      if (availableDates.length === 0) return null;
      const sorted = [...availableDates].sort();
      return { start: sorted[0], end: sorted[sorted.length - 1] };
    }
  }
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function toIso(year: number, month: number, day: number): string | null {
  if (year < 1990 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() + 1 !== month ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function inferSlashDateOrder(values: unknown[]): 'DMY' | 'MDY' {
  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/.exec(raw.trim());
    if (!m) continue;
    const first = Number(m[1]);
    const second = Number(m[2]);
    if (first > 12 && second <= 12) return 'DMY';
    if (second > 12 && first <= 12) return 'MDY';
  }
  // Meta Ads India/international exports default to YYYY-MM-DD or DD/MM/YYYY
  return 'DMY';
}

export function parseFlexibleDate(
  raw: unknown,
  slashOrder: 'DMY' | 'MDY' = 'DMY'
): string | null {
  if (raw === null || raw === undefined || raw === '') return null;

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = raw.getMonth() + 1;
    const d = raw.getDate();
    return toIso(y, m, d);
  }

  // Excel serial date (days since 1899-12-30)
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 90000) {
    const utcDays = Math.floor(raw - 25569);
    const utcMs = utcDays * 86400 * 1000;
    const dt = new Date(utcMs);
    return toIso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  const str = String(raw).trim();
  if (!str) return null;

  // Handle date range strings like "2026-12-10 - 2026-12-10" by taking first date
  const rangeSplit = str.split(/\s+[-–to]+\s+/i);
  const candidate = rangeSplit.length > 1 && /\d/.test(rangeSplit[0]) ? rangeSplit[0].trim() : str;

  // ISO YYYY-MM-DD or YYYY/MM/DD (optionally with timestamp)
  const isoMatch = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[T\s].*)?$/.exec(candidate);
  if (isoMatch) {
    return toIso(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // Numeric DD/MM/YYYY or MM/DD/YYYY or DD-MM-YYYY
  const slashMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s.*)?$/.exec(candidate);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const p2 = Number(slashMatch[2]);
    let yr = Number(slashMatch[3]);
    if (yr < 100) yr += 2000;

    if (p1 > 12) return toIso(yr, p2, p1);
    if (p2 > 12) return toIso(yr, p1, p2);
    return slashOrder === 'DMY' ? toIso(yr, p2, p1) : toIso(yr, p1, p2);
  }

  // DD MMM YYYY or DD-MMM-YYYY (e.g. "10 Dec 2026", "10-Dec-2026")
  const dmyText = /^(\d{1,2})[\s\-]([A-Za-z]+),?[\s\-](\d{2,4})$/.exec(candidate);
  if (dmyText) {
    const day = Number(dmyText[1]);
    const mon = MONTH_MAP[dmyText[2].toLowerCase()];
    let yr = Number(dmyText[3]);
    if (yr < 100) yr += 2000;
    if (mon) return toIso(yr, mon, day);
  }

  // MMM DD, YYYY (e.g. "Dec 10, 2026")
  const mdyText = /^([A-Za-z]+)[\s\-](\d{1,2}),?[\s\-](\d{2,4})$/.exec(candidate);
  if (mdyText) {
    const mon = MONTH_MAP[mdyText[1].toLowerCase()];
    const day = Number(mdyText[2]);
    let yr = Number(mdyText[3]);
    if (yr < 100) yr += 2000;
    if (mon) return toIso(yr, mon, day);
  }

  // Fallback native Date parsing only when unambiguous
  const parsed = new Date(candidate);
  if (!Number.isNaN(parsed.getTime())) {
    return toIso(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
  }

  return null;
}
