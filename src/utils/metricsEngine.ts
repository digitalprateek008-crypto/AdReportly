import {
  ColumnMapping,
  ComputedCampaignRow,
  ComputedDailyPoint,
  ComputedReportMetrics,
  GstCostBasis,
  ReportConfig,
  ReportInsight,
  SheetData,
} from '../types/report';
import {
  inferSlashDateOrder,
  parseFlexibleDate,
  resolveDateRangeForPreset,
} from './dateUtils';
import {
  formatCurrencyPrecise,
  formatDisplayDate,
  formatNumber,
  formatRoas,
} from './formatters';

export function parseNumericCell(raw: unknown): {
  value: number | null;
  invalid: boolean;
} {
  if (raw === null || raw === undefined) {
    return { value: null, invalid: false };
  }
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return { value: null, invalid: true };
    return { value: raw, invalid: false };
  }
  const str = String(raw).trim();
  if (
    str === '' ||
    str === '-' ||
    str === '—' ||
    str.toLowerCase() === 'n/a' ||
    str.toLowerCase() === 'na' ||
    str.toLowerCase() === 'null'
  ) {
    return { value: null, invalid: false };
  }

  // Strip currency symbols, currency codes, commas, percentage signs, and whitespace
  const cleaned = str
    .replace(/[₹$£€,%]/g, '')
    .replace(/\b(INR|USD|AED|GBP|EUR)\b/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (cleaned === '') return { value: null, invalid: false };
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return { value: null, invalid: true };
  }
  return { value: parsed, invalid: false };
}

export function calculateGstBreakdown(
  rawSpend: number,
  gstApplicable: boolean,
  gstRate: number,
  gstCostBasis: GstCostBasis
): { baseSpend: number; gstAmount: number; totalSpendInclGst: number } {
  const safeRate = Math.max(0, Math.min(100, Number.isFinite(gstRate) ? gstRate : 0));
  if (!gstApplicable || safeRate === 0) {
    return {
      baseSpend: rawSpend,
      gstAmount: 0,
      totalSpendInclGst: rawSpend,
    };
  }
  if (gstCostBasis === 'inclusive') {
    const baseSpend = rawSpend / (1 + safeRate / 100);
    const gstAmount = rawSpend - baseSpend;
    return {
      baseSpend,
      gstAmount,
      totalSpendInclGst: rawSpend,
    };
  }
  // Exclusive of GST
  const gstAmount = rawSpend * (safeRate / 100);
  return {
    baseSpend: rawSpend,
    gstAmount,
    totalSpendInclGst: rawSpend + gstAmount,
  };
}

export function getConversionColumnForConfig(
  config: ReportConfig,
  mapping: ColumnMapping
): { column: string | null; label: string } {
  switch (config.conversionMetric) {
    case 'leads':
      return {
        column: mapping.leads || mapping.results,
        label: mapping.leads ? 'Leads' : 'Results',
      };
    case 'websitePurchases':
      return {
        column: mapping.websitePurchases || mapping.results,
        label: mapping.websitePurchases ? 'Purchases' : 'Results',
      };
    case 'appInstalls':
      return {
        column: mapping.appInstalls || mapping.results,
        label: mapping.appInstalls ? 'App Installs' : 'Results',
      };
    case 'custom':
      return {
        column: config.customConversionColumn || mapping.results,
        label: config.customConversionColumn || 'Results',
      };
    case 'results':
    default:
      return {
        column: mapping.results,
        label: 'Results',
      };
  }
}

export function getConversionValueColumnForConfig(
  config: ReportConfig,
  mapping: ColumnMapping
): string | null {
  if (config.conversionValueSource === 'none') return null;
  if (config.conversionValueSource === 'custom_column') {
    return config.customConversionValueColumn || null;
  }
  return mapping.purchaseConversionValue;
}

export function extractSheetDateSummary(
  sheet: SheetData,
  mapping: ColumnMapping
): {
  availableDates: string[];
  slashOrder: 'DMY' | 'MDY';
  invalidDateRows: number;
} {
  if (!mapping.reportingDate) {
    return { availableDates: [], slashOrder: 'DMY', invalidDateRows: 0 };
  }
  const rawDates = sheet.rows.map((r) => r[mapping.reportingDate!]);
  const slashOrder = inferSlashDateOrder(rawDates);
  const dateSet = new Set<string>();
  let invalidDateRows = 0;

  for (const raw of rawDates) {
    const parsed = parseFlexibleDate(raw, slashOrder);
    if (parsed) {
      dateSet.add(parsed);
    } else if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
      invalidDateRows++;
    }
  }

  return {
    availableDates: Array.from(dateSet).sort(),
    slashOrder,
    invalidDateRows,
  };
}

function generateInsights(
  campaigns: ComputedCampaignRow[],
  baseSpend: number,
  totalResults: number | null,
  resultsLabel: string,
  totalConversionValue: number | null,
  roasExclGst: number | null,
  currency: ReportConfig['currency']
): ReportInsight[] {
  const insights: ReportInsight[] = [];

  if (campaigns.length === 0) {
    return [
      {
        id: 'insufficient-data',
        category: 'warning',
        title: 'Insufficient Data',
        detail: 'No matching campaign rows were found for the selected reporting period.',
      },
    ];
  }

  // 1. Overall Conversion Value vs Spend summary
  if (totalConversionValue !== null && baseSpend > 0 && roasExclGst !== null) {
    insights.push({
      id: 'value-vs-spend',
      category: 'summary',
      title: 'Revenue Return Overview',
      detail: `Total attributed conversion value of ${formatCurrencyPrecise(
        totalConversionValue,
        currency
      )} against ${formatCurrencyPrecise(
        baseSpend,
        currency
      )} in base ad spend delivered an overall ROAS of ${formatRoas(roasExclGst)}.`,
    });
  } else if (totalResults !== null) {
    insights.push({
      id: 'results-summary',
      category: 'summary',
      title: 'Conversion Volume Summary',
      detail: `Campaigns generated ${formatNumber(
        totalResults,
        currency
      )} total ${resultsLabel.toLowerCase()} across ${campaigns.length} active campaign${
        campaigns.length === 1 ? '' : 's'
      } on ${formatCurrencyPrecise(baseSpend, currency)} base spend.`,
    });
  }

  // 2. Highest number of conversions
  const withResults = campaigns.filter((c) => c.results !== null && c.results > 0);
  if (withResults.length > 0) {
    const topVol = [...withResults].sort((a, b) => (b.results ?? 0) - (a.results ?? 0))[0];
    const share =
      totalResults && totalResults > 0
        ? ` (${(((topVol.results ?? 0) / totalResults) * 100).toFixed(1)}% of total)`
        : '';
    insights.push({
      id: 'top-volume',
      category: 'top-performer',
      title: 'Highest Conversion Volume',
      detail: `${topVol.campaignName} generated the highest volume with ${formatNumber(
        topVol.results,
        currency
      )} ${resultsLabel.toLowerCase()}${share} at ${formatCurrencyPrecise(
        topVol.costPerResult,
        currency
      )} per result.`,
    });
  } else if (totalResults === 0) {
    insights.push({
      id: 'zero-conversions',
      category: 'warning',
      title: 'Zero Conversions Recorded',
      detail: `No ${resultsLabel.toLowerCase()} were recorded in the selected date range. Verify pixel/conversion tracking or review targeting and creatives.`,
    });
  }

  // 3. Lowest Cost Per Result (only meaningful when >= 2 campaigns have results)
  if (withResults.length >= 2) {
    const bestCpr = [...withResults].sort(
      (a, b) => (a.costPerResult ?? Infinity) - (b.costPerResult ?? Infinity)
    )[0];
    insights.push({
      id: 'best-cpr',
      category: 'efficiency',
      title: 'Lowest Cost Per Result',
      detail: `${bestCpr.campaignName} achieved the lowest cost efficiency at ${formatCurrencyPrecise(
        bestCpr.costPerResult,
        currency
      )} per ${resultsLabel.toLowerCase().replace(/s$/, '')} across ${formatNumber(
        bestCpr.results,
        currency
      )} results.`,
    });
  }

  // 4. Highest ROAS campaign
  const withRoas = campaigns.filter((c) => c.roasExclGst !== null && c.baseSpend > 0);
  if (withRoas.length >= 2) {
    const topRoas = [...withRoas].sort((a, b) => (b.roasExclGst ?? 0) - (a.roasExclGst ?? 0))[0];
    insights.push({
      id: 'top-roas',
      category: 'top-performer',
      title: 'Highest Return on Ad Spend',
      detail: `${topRoas.campaignName} led efficiency with ${formatRoas(
        topRoas.roasExclGst
      )} ROAS (${formatCurrencyPrecise(topRoas.conversionValue, currency)} value on ${formatCurrencyPrecise(
        topRoas.baseSpend,
        currency
      )} spend).`,
    });
  }

  // 5. High spend with relatively low conversions or zero conversions
  if (campaigns.length >= 2 && totalResults !== null && totalResults > 0) {
    const overallCpr = baseSpend / totalResults;
    const highSpendLowPerf = campaigns
      .filter((c) => {
        const spendShare = baseSpend > 0 ? c.baseSpend / baseSpend : 0;
        if (spendShare < 0.15) return false;
        if (c.results === 0) return true;
        return c.costPerResult !== null && c.costPerResult > overallCpr * 1.35;
      })
      .sort((a, b) => b.baseSpend - a.baseSpend)[0];

    if (highSpendLowPerf) {
      insights.push({
        id: 'high-spend-warning',
        category: 'warning',
        title: 'Optimization Opportunity',
        detail:
          highSpendLowPerf.results === 0
            ? `${highSpendLowPerf.campaignName} spent ${formatCurrencyPrecise(
                highSpendLowPerf.baseSpend,
                currency
              )} (${((highSpendLowPerf.baseSpend / baseSpend) * 100).toFixed(
                1
              )}% of budget) with 0 ${resultsLabel.toLowerCase()} in this period.`
            : `${highSpendLowPerf.campaignName} spent ${formatCurrencyPrecise(
                highSpendLowPerf.baseSpend,
                currency
              )} at ${formatCurrencyPrecise(
                highSpendLowPerf.costPerResult,
                currency
              )} CPR — ${(((highSpendLowPerf.costPerResult! - overallCpr) / overallCpr) * 100).toFixed(
                0
              )}% higher than the account average (${formatCurrencyPrecise(overallCpr, currency)}).`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      id: 'insufficient-metrics',
      category: 'summary',
      title: 'Limited Metrics Available',
      detail:
        'Only spend data is mapped for this dataset. Map Results or Purchase Conversion Value to unlock deeper efficiency insights.',
    });
  }

  return insights;
}

export function computeReportMetrics(
  sheet: SheetData,
  mapping: ColumnMapping,
  config: ReportConfig,
  timeZone = 'Asia/Kolkata',
  deduplicateRows = true
): ComputedReportMetrics {
  const warnings: string[] = [];
  const { availableDates, slashOrder, invalidDateRows } = extractSheetDateSummary(sheet, mapping);

  if (invalidDateRows > 0) {
    warnings.push(`${invalidDateRows} row(s) had unrecognized date formats and were skipped.`);
  }

  const targetRange = resolveDateRangeForPreset(
    config.datePreset,
    config.customStartDate,
    config.customEndDate,
    availableDates,
    timeZone
  );

  // Deduplicate exact rows if requested
  let workingRows = sheet.rows;
  let duplicateRowsRemoved = 0;
  if (deduplicateRows && sheet.duplicateRowsCount > 0) {
    const seen = new Set<string>();
    const deduped: Record<string, unknown>[] = [];
    for (const r of sheet.rows) {
      const sig = JSON.stringify(r);
      if (seen.has(sig)) {
        duplicateRowsRemoved++;
      } else {
        seen.add(sig);
        deduped.push(r);
      }
    }
    workingRows = deduped;
    if (duplicateRowsRemoved > 0) {
      warnings.push(`Removed ${duplicateRowsRemoved} exact duplicate row(s) before aggregation.`);
    }
  }

  // Filter rows by date range
  const matchedRows: Array<{ row: Record<string, unknown>; isoDate: string }> = [];
  for (const row of workingRows) {
    if (!mapping.reportingDate) continue;
    const isoDate = parseFlexibleDate(row[mapping.reportingDate], slashOrder);
    if (!isoDate) continue;
    if (targetRange) {
      if (isoDate >= targetRange.start && isoDate <= targetRange.end) {
        matchedRows.push({ row, isoDate });
      }
    }
  }

  let dateMismatchError: string | null = null;
  if (!mapping.reportingDate) {
    dateMismatchError = 'Reporting Date column is not mapped. Please map a date column first.';
  } else if (!mapping.amountSpent) {
    dateMismatchError = 'Amount Spent column is not mapped. Please map the spend column first.';
  } else if (availableDates.length === 0) {
    dateMismatchError = 'No valid dates could be parsed from the selected Reporting Date column.';
  } else if (targetRange && matchedRows.length === 0) {
    const rangeDesc =
      targetRange.start === targetRange.end
        ? formatDisplayDate(targetRange.start)
        : `${formatDisplayDate(targetRange.start)} – ${formatDisplayDate(targetRange.end)}`;
    const fileMin = formatDisplayDate(availableDates[0]);
    const fileMax = formatDisplayDate(availableDates[availableDates.length - 1]);
    dateMismatchError = `No rows found for ${rangeDesc}. Your uploaded export contains dates from ${fileMin} to ${fileMax}. Select a date present in the file instead of generating a mismatched report.`;
  }

  const { column: convColumn, label: resultsLabel } = getConversionColumnForConfig(config, mapping);
  const convValueColumn = getConversionValueColumnForConfig(config, mapping);

  if (!convColumn) {
    warnings.push(
      `Conversion metric column (${config.conversionMetric}) is not mapped — Results and Cost Per Result will display as "Not Available".`
    );
  }
  if (!convValueColumn) {
    warnings.push(
      'Conversion Value column is not available or disabled — Conversion Value and ROAS will display as "Not Available".'
    );
  }

  let invalidNumericCount = 0;
  let totalRawSpend = 0;
  let totalResultsSum = 0;
  let hasAnyResultValue = false;
  let totalPurchasesSum = 0;
  let hasAnyPurchaseValue = false;
  let totalImpressionsSum = 0;
  let hasAnyImpressionsValue = false;
  let totalReachSum = 0;
  let hasAnyReachValue = false;
  let totalClicksSum = 0;
  let hasAnyClicksValue = false;
  let totalConvValueSum = 0;
  let hasAnyConvValue = false;
  let missingConversionValueRowCount = 0;
  let weightedRoasNumerator = 0;
  let weightedRoasDenominator = 0;

  interface CampaignAcc {
    campaignName: string;
    rowCount: number;
    adSets: Set<string>;
    rawSpend: number;
    resultsSum: number;
    hasResults: boolean;
    resultTypes: Set<string>;
    purchasesSum: number;
    hasPurchases: boolean;
    impressionsSum: number;
    hasImpressions: boolean;
    reachSum: number;
    hasReach: boolean;
    clicksSum: number;
    hasClicks: boolean;
    convValueSum: number;
    hasConvValue: boolean;
    roasSpendSum: number;
    roasWeightedSum: number;
  }

  const campaignMap = new Map<string, CampaignAcc>();
  const dailyMap = new Map<
    string,
    { rawSpend: number; conversionValue: number; results: number; impressions: number; linkClicks: number }
  >();
  const filteredDateSet = new Set<string>();

  for (const { row, isoDate } of matchedRows) {
    filteredDateSet.add(isoDate);

    const campaignName =
      mapping.campaignName && String(row[mapping.campaignName] ?? '').trim() !== ''
        ? String(row[mapping.campaignName]).trim()
        : 'Unnamed Campaign';

    const adSetName =
      mapping.adSetName && String(row[mapping.adSetName] ?? '').trim() !== ''
        ? String(row[mapping.adSetName]).trim()
        : '';

    const spendParsed = mapping.amountSpent
      ? parseNumericCell(row[mapping.amountSpent])
      : { value: null, invalid: false };
    if (spendParsed.invalid) invalidNumericCount++;
    const rowSpend = spendParsed.value ?? 0;

    const resultsParsed = convColumn
      ? parseNumericCell(row[convColumn])
      : { value: null, invalid: false };
    if (resultsParsed.invalid) invalidNumericCount++;

    const purchasesParsed = mapping.websitePurchases
      ? parseNumericCell(row[mapping.websitePurchases])
      : { value: null, invalid: false };

    const imprParsed = mapping.impressions
      ? parseNumericCell(row[mapping.impressions])
      : { value: null, invalid: false };
    if (imprParsed.invalid) invalidNumericCount++;

    const reachParsed = mapping.reach
      ? parseNumericCell(row[mapping.reach])
      : { value: null, invalid: false };

    const clicksParsed = mapping.linkClicks
      ? parseNumericCell(row[mapping.linkClicks])
      : { value: null, invalid: false };
    if (clicksParsed.invalid) invalidNumericCount++;

    const convValParsed = convValueColumn
      ? parseNumericCell(row[convValueColumn])
      : { value: null, invalid: false };
    if (convValParsed.invalid) invalidNumericCount++;

    const reportedRoasParsed = mapping.purchaseRoas
      ? parseNumericCell(row[mapping.purchaseRoas])
      : { value: null, invalid: false };

    totalRawSpend += rowSpend;
    if (resultsParsed.value !== null) {
      totalResultsSum += resultsParsed.value;
      hasAnyResultValue = true;
    }
    if (purchasesParsed.value !== null) {
      totalPurchasesSum += purchasesParsed.value;
      hasAnyPurchaseValue = true;
    }
    if (imprParsed.value !== null) {
      totalImpressionsSum += imprParsed.value;
      hasAnyImpressionsValue = true;
    }
    if (reachParsed.value !== null) {
      totalReachSum += reachParsed.value;
      hasAnyReachValue = true;
    }
    if (clicksParsed.value !== null) {
      totalClicksSum += clicksParsed.value;
      hasAnyClicksValue = true;
    }
    if (convValueColumn) {
      if (convValParsed.value !== null) {
        totalConvValueSum += convValParsed.value;
        hasAnyConvValue = true;
      } else {
        missingConversionValueRowCount++;
      }
    }

    if (reportedRoasParsed.value !== null && rowSpend > 0) {
      weightedRoasNumerator += reportedRoasParsed.value * rowSpend;
      weightedRoasDenominator += rowSpend;
    }

    // Daily aggregation
    const dayEntry = dailyMap.get(isoDate) || {
      rawSpend: 0,
      conversionValue: 0,
      results: 0,
      impressions: 0,
      linkClicks: 0,
    };
    dayEntry.rawSpend += rowSpend;
    dayEntry.conversionValue += convValParsed.value ?? 0;
    dayEntry.results += resultsParsed.value ?? 0;
    dayEntry.impressions += imprParsed.value ?? 0;
    dayEntry.linkClicks += clicksParsed.value ?? 0;
    dailyMap.set(isoDate, dayEntry);

    // Campaign aggregation
    let acc = campaignMap.get(campaignName);
    if (!acc) {
      acc = {
        campaignName,
        rowCount: 0,
        adSets: new Set<string>(),
        rawSpend: 0,
        resultsSum: 0,
        hasResults: false,
        resultTypes: new Set<string>(),
        purchasesSum: 0,
        hasPurchases: false,
        impressionsSum: 0,
        hasImpressions: false,
        reachSum: 0,
        hasReach: false,
        clicksSum: 0,
        hasClicks: false,
        convValueSum: 0,
        hasConvValue: false,
        roasSpendSum: 0,
        roasWeightedSum: 0,
      };
      campaignMap.set(campaignName, acc);
    }

    acc.rowCount++;
    if (adSetName) acc.adSets.add(adSetName);
    acc.rawSpend += rowSpend;

    if (resultsParsed.value !== null) {
      acc.resultsSum += resultsParsed.value;
      acc.hasResults = true;
    }
    if (mapping.resultType && row[mapping.resultType]) {
      acc.resultTypes.add(String(row[mapping.resultType]).trim());
    }
    if (purchasesParsed.value !== null) {
      acc.purchasesSum += purchasesParsed.value;
      acc.hasPurchases = true;
    }
    if (imprParsed.value !== null) {
      acc.impressionsSum += imprParsed.value;
      acc.hasImpressions = true;
    }
    if (reachParsed.value !== null) {
      acc.reachSum += reachParsed.value;
      acc.hasReach = true;
    }
    if (clicksParsed.value !== null) {
      acc.clicksSum += clicksParsed.value;
      acc.hasClicks = true;
    }
    if (convValParsed.value !== null) {
      acc.convValueSum += convValParsed.value;
      acc.hasConvValue = true;
    }
    if (reportedRoasParsed.value !== null && rowSpend > 0) {
      acc.roasWeightedSum += reportedRoasParsed.value * rowSpend;
      acc.roasSpendSum += rowSpend;
    }
  }

  if (invalidNumericCount > 0) {
    warnings.push(`${invalidNumericCount} cell(s) contained non-numeric values and were ignored.`);
  }

  if (convValueColumn && missingConversionValueRowCount > 0 && matchedRows.length > 0) {
    warnings.push(
      `${missingConversionValueRowCount} of ${matchedRows.length} row(s) had blank Conversion Value cells; missing values were not fabricated.`
    );
  }

  const reachIsSummedWarning = Boolean(mapping.reach && hasAnyReachValue && matchedRows.length > 1);
  if (reachIsSummedWarning) {
    warnings.push(
      'Total Reach shown is the sum of reported campaign/row reach values, not deduplicated account-level reach.'
    );
  }

  const gstTotals = calculateGstBreakdown(
    totalRawSpend,
    config.gstApplicable,
    config.gstRate,
    config.gstCostBasis
  );

  const totalResults = convColumn && hasAnyResultValue ? totalResultsSum : null;
  const totalPurchases = mapping.websitePurchases && hasAnyPurchaseValue ? totalPurchasesSum : null;
  const totalImpressions = mapping.impressions && hasAnyImpressionsValue ? totalImpressionsSum : null;
  const totalReach = mapping.reach && hasAnyReachValue ? totalReachSum : null;
  const totalLinkClicks = mapping.linkClicks && hasAnyClicksValue ? totalClicksSum : null;
  const totalConversionValue = convValueColumn && hasAnyConvValue ? totalConvValueSum : null;

  // Overall metrics calculated strictly from totals (never averaged from campaign rows)
  const costPerResult =
    totalResults !== null && totalResults > 0 ? gstTotals.baseSpend / totalResults : null;
  const costPerPurchase =
    totalPurchases !== null && totalPurchases > 0 ? gstTotals.baseSpend / totalPurchases : null;
  const ctr =
    totalImpressions !== null && totalImpressions > 0 && totalLinkClicks !== null
      ? (totalLinkClicks / totalImpressions) * 100
      : null;
  const cpc =
    totalLinkClicks !== null && totalLinkClicks > 0 ? gstTotals.baseSpend / totalLinkClicks : null;
  const cpm =
    totalImpressions !== null && totalImpressions > 0
      ? (gstTotals.baseSpend / totalImpressions) * 1000
      : null;
  const roasExclGst =
    totalConversionValue !== null && gstTotals.baseSpend > 0
      ? totalConversionValue / gstTotals.baseSpend
      : null;
  const roasInclGst =
    totalConversionValue !== null && gstTotals.totalSpendInclGst > 0
      ? totalConversionValue / gstTotals.totalSpendInclGst
      : null;

  const campaigns: ComputedCampaignRow[] = Array.from(campaignMap.values())
    .map((acc) => {
      const cgst = calculateGstBreakdown(
        acc.rawSpend,
        config.gstApplicable,
        config.gstRate,
        config.gstCostBasis
      );
      const res = convColumn && acc.hasResults ? acc.resultsSum : null;
      const pur = mapping.websitePurchases && acc.hasPurchases ? acc.purchasesSum : null;
      const imp = mapping.impressions && acc.hasImpressions ? acc.impressionsSum : null;
      const rch = mapping.reach && acc.hasReach ? acc.reachSum : null;
      const clk = mapping.linkClicks && acc.hasClicks ? acc.clicksSum : null;
      const val = convValueColumn && acc.hasConvValue ? acc.convValueSum : null;

      return {
        campaignName: acc.campaignName,
        rowCount: acc.rowCount,
        adSetCount: acc.adSets.size,
        baseSpend: cgst.baseSpend,
        gstAmount: cgst.gstAmount,
        totalSpendInclGst: cgst.totalSpendInclGst,
        results: res,
        resultType:
          acc.resultTypes.size === 1
            ? Array.from(acc.resultTypes)[0]
            : acc.resultTypes.size > 1
              ? 'Mixed'
              : resultsLabel,
        costPerResult: res !== null && res > 0 ? cgst.baseSpend / res : null,
        purchases: pur,
        costPerPurchase: pur !== null && pur > 0 ? cgst.baseSpend / pur : null,
        impressions: imp,
        reach: rch,
        linkClicks: clk,
        ctr: imp !== null && imp > 0 && clk !== null ? (clk / imp) * 100 : null,
        cpc: clk !== null && clk > 0 ? cgst.baseSpend / clk : null,
        cpm: imp !== null && imp > 0 ? (cgst.baseSpend / imp) * 1000 : null,
        conversionValue: val,
        roasExclGst: val !== null && cgst.baseSpend > 0 ? val / cgst.baseSpend : null,
        roasInclGst:
          val !== null && cgst.totalSpendInclGst > 0 ? val / cgst.totalSpendInclGst : null,
        reportedPurchaseRoas:
          acc.roasSpendSum > 0 ? acc.roasWeightedSum / acc.roasSpendSum : null,
      };
    })
    .sort((a, b) => b.baseSpend - a.baseSpend);

  const dailySeries: ComputedDailyPoint[] = Array.from(dailyMap.entries())
    .sort(([d1], [d2]) => d1.localeCompare(d2))
    .map(([date, d]) => {
      const dgst = calculateGstBreakdown(
        d.rawSpend,
        config.gstApplicable,
        config.gstRate,
        config.gstCostBasis
      );
      return {
        date,
        baseSpend: dgst.baseSpend,
        conversionValue: d.conversionValue,
        results: d.results,
        impressions: d.impressions,
        linkClicks: d.linkClicks,
      };
    });

  const insights = generateInsights(
    campaigns,
    gstTotals.baseSpend,
    totalResults,
    resultsLabel,
    totalConversionValue,
    roasExclGst,
    config.currency
  );

  return {
    matchedRowsCount: matchedRows.length,
    duplicateRowsRemoved,
    filteredDates: Array.from(filteredDateSet).sort(),
    availableDatesInFile: availableDates,
    targetDateRange: targetRange,
    dateMismatchError,
    totalRawSpend,
    baseSpend: gstTotals.baseSpend,
    gstAmount: gstTotals.gstAmount,
    totalSpendInclGst: gstTotals.totalSpendInclGst,
    totalResults,
    resultsLabel,
    costPerResult,
    totalPurchases,
    costPerPurchase,
    totalImpressions,
    totalReach,
    reachIsSummedWarning,
    totalLinkClicks,
    ctr,
    cpc,
    cpm,
    totalConversionValue,
    hasMissingConversionValueRows: missingConversionValueRowCount > 0,
    missingConversionValueRowCount,
    roasExclGst,
    roasInclGst,
    reportedPurchaseRoasWeighted:
      weightedRoasDenominator > 0 ? weightedRoasNumerator / weightedRoasDenominator : null,
    campaigns,
    dailySeries,
    insights,
    warnings,
  };
}
