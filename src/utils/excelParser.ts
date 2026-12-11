import * as XLSX from 'xlsx';
import { ParsedWorkbook, SheetData } from '../types/report';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.xlsx', '.xls', '.csv'];

export class FileParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileParseError';
  }
}

function isRowEmpty(row: unknown[]): boolean {
  return row.every((cell) => cell === null || cell === undefined || String(cell).trim() === '');
}

function isMetaSummaryRow(rowObj: Record<string, unknown>, headers: string[]): boolean {
  const firstCol = headers[0] ? String(rowObj[headers[0]] ?? '').trim().toLowerCase() : '';
  if (firstCol === 'total' || firstCol === 'totals' || firstCol === 'grand total') {
    return true;
  }
  // Meta Ads exports sometimes include a final summary row where Date/Campaign are empty but Spend is populated
  const dateLikeKeys = headers.filter((h) =>
    /^(reporting|day|date|campaign)/i.test(h.trim())
  );
  if (dateLikeKeys.length > 0) {
    const allMetaKeysBlank = dateLikeKeys.every(
      (k) => String(rowObj[k] ?? '').trim() === ''
    );
    if (allMetaKeysBlank) {
      return true;
    }
  }
  return false;
}

function findHeaderRowIndex(matrix: unknown[][]): number {
  const limit = Math.min(matrix.length, 8);
  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < limit; i++) {
    const row = matrix[i];
    if (!row || isRowEmpty(row)) continue;
    const nonEmptyCells = row.filter((c) => c !== null && c !== undefined && String(c).trim() !== '');
    const stringCells = nonEmptyCells.filter((c) => typeof c === 'string' && !/^[\d.,₹$£€%+-]+$/.test(c.trim()));
    const score = stringCells.length * 2 + nonEmptyCells.length;
    if (score > bestScore && nonEmptyCells.length >= 2) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function parseSheetMatrix(name: string, matrix: unknown[][]): SheetData | null {
  if (!matrix || matrix.length === 0) return null;

  const headerIdx = findHeaderRowIndex(matrix);
  const rawHeaderRow = matrix[headerIdx];
  if (!rawHeaderRow || isRowEmpty(rawHeaderRow)) return null;

  const headers: string[] = [];
  const seenHeaders = new Map<string, number>();

  rawHeaderRow.forEach((cell, idx) => {
    const base = String(cell ?? '').trim() || `Column_${idx + 1}`;
    const count = seenHeaders.get(base) || 0;
    seenHeaders.set(base, count + 1);
    headers.push(count === 0 ? base : `${base} (${count + 1})`);
  });

  const rows: Record<string, unknown>[] = [];
  let blankRowsSkipped = 0;
  let duplicateRowsCount = 0;
  const seenSignatures = new Set<string>();

  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const rawRow = matrix[r];
    if (!rawRow || isRowEmpty(rawRow)) {
      blankRowsSkipped++;
      continue;
    }

    const rowObj: Record<string, unknown> = {};
    headers.forEach((h, cIdx) => {
      rowObj[h] = rawRow[cIdx] !== undefined ? rawRow[cIdx] : '';
    });

    if (isMetaSummaryRow(rowObj, headers)) {
      continue;
    }

    const sig = JSON.stringify(rowObj);
    if (seenSignatures.has(sig)) {
      duplicateRowsCount++;
    } else {
      seenSignatures.add(sig);
    }

    rows.push(rowObj);
  }

  if (rows.length === 0) return null;

  return {
    name,
    headers,
    rows,
    blankRowsSkipped,
    duplicateRowsCount,
  };
}

export async function parseMetaAdsFile(file: File): Promise<ParsedWorkbook> {
  const lowerName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExtension) {
    throw new FileParseError(
      'Unsupported file format. Please upload a valid .xlsx, .xls, or .csv file exported from Meta Ads Manager.'
    );
  }

  if (file.size === 0) {
    throw new FileParseError('The uploaded file is empty (0 bytes). Please select a valid Meta Ads export.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new FileParseError('File exceeds the 25 MB limit. Please export a smaller date range from Meta Ads Manager.');
  }

  let workbook: XLSX.WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: false,
      raw: true,
    });
  } catch {
    throw new FileParseError(
      'Could not read this file. The Excel or CSV file appears corrupted or password-protected.'
    );
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new FileParseError('No worksheets were found in this file.');
  }

  const sheets: Record<string, SheetData> = {};
  const validSheetNames: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    if (!ws) continue;
    try {
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
        header: 1,
        defval: '',
        blankrows: true,
      });
      const parsed = parseSheetMatrix(sheetName, matrix);
      if (parsed) {
        sheets[sheetName] = parsed;
        validSheetNames.push(sheetName);
      }
    } catch {
      // Skip unreadable sheet while checking others
    }
  }

  if (validSheetNames.length === 0) {
    throw new FileParseError(
      'All worksheets in this file are empty or contain no tabular data rows.'
    );
  }

  // Pick the worksheet with the most rows as default
  const selectedSheet = validSheetNames.reduce((best, curr) =>
    sheets[curr].rows.length > sheets[best].rows.length ? curr : best
  , validSheetNames[0]);

  return {
    fileName: file.name,
    fileSize: file.size,
    sheetNames: validSheetNames,
    selectedSheet,
    sheets,
    uploadedAt: new Date().toISOString(),
  };
}

export function generateSampleMetaAdsWorkbookBlob(): { blob: Blob; fileName: string } {
  const todayFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const todayStr = todayFormatter.format(new Date());
  const todayDt = new Date(`${todayStr}T00:00:00Z`);

  const daysAgo = (n: number) => {
    const d = new Date(todayDt);
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
  };

  const rows: Record<string, string | number>[] = [];
  const campaigns = [
    {
      name: 'Implants Lead Gen — Reels & Feed',
      adSet: 'Lookalike 2% — South Mumbai',
      ad: 'Video_Dental_Implants_Testimonial_v2',
      resultType: 'Leads',
      baseSpend: 18450,
      baseImpr: 68400,
      baseReach: 51200,
      baseClicks: 1020,
      baseLeads: 54,
      basePurchases: 14,
      baseValue: 88200,
    },
    {
      name: 'Invisible Aligners — Broad Targeting',
      adSet: 'Age 22-40 — Metro Tier 1',
      ad: 'Carousel_Aligners_BeforeAfter',
      resultType: 'Leads',
      baseSpend: 15200,
      baseImpr: 58900,
      baseReach: 44800,
      baseClicks: 810,
      baseLeads: 43,
      basePurchases: 11,
      baseValue: 69400,
    },
    {
      name: 'Retargeting — Website Visitors 30D',
      adSet: 'Custom Audience — Landing Page 30D',
      ad: 'Static_Free_Consultation_Offer',
      resultType: 'Leads',
      baseSpend: 10600,
      baseImpr: 31200,
      baseReach: 19400,
      baseClicks: 590,
      baseLeads: 35,
      basePurchases: 10,
      baseValue: 51500,
    },
    {
      name: 'Smile Makeover — Local Awareness',
      adSet: '10km Radius — Bandra & Juhu',
      ad: 'Reel_Clinic_Tour_DrKapoor',
      resultType: 'Leads',
      baseSpend: 8900,
      baseImpr: 41800,
      baseReach: 34200,
      baseClicks: 420,
      baseLeads: 21,
      basePurchases: 4,
      baseValue: 23800,
    },
  ];

  // Generate 7 days ending yesterday in Asia/Kolkata so "Yesterday" and "Last 7 Days" work immediately
  for (let d = 7; d >= 1; d--) {
    const dateStr = daysAgo(d);
    const factor = d === 1 ? 1.0 : 0.88 + ((d % 3) * 0.08);
    for (const c of campaigns) {
      const spent = Math.round(c.baseSpend * factor);
      const impr = Math.round(c.baseImpr * factor);
      const reach = Math.round(c.baseReach * factor);
      const clicks = Math.round(c.baseClicks * factor);
      const leads = Math.max(1, Math.round(c.baseLeads * factor));
      const purchases = Math.max(1, Math.round(c.basePurchases * factor));
      const convValue = Math.round(c.baseValue * factor);
      rows.push({
        'Reporting starts': dateStr,
        'Reporting ends': dateStr,
        'Campaign name': c.name,
        'Ad set name': c.adSet,
        'Ad name': c.ad,
        'Amount spent (INR)': spent.toFixed(2),
        'Impressions': impr,
        'Reach': reach,
        'Link clicks': clicks,
        'CTR (link click-through rate)': `${((clicks / impr) * 100).toFixed(2)}%`,
        'CPC (cost per link click)': (spent / clicks).toFixed(2),
        'CPM (cost per 1,000 impressions)': ((spent / impr) * 1000).toFixed(2),
        'Results': leads,
        'Result indicator': c.resultType,
        'Cost per result': (spent / leads).toFixed(2),
        'Website purchases': purchases,
        'Leads': leads,
        'Purchase conversion value': convValue.toFixed(2),
        'Purchase ROAS (return on ad spend)': (convValue / spent).toFixed(2),
      });
    }
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Meta Ads Export');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return {
    blob: new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    fileName: `meta_ads_export_${daysAgo(1)}.xlsx`,
  };
}
