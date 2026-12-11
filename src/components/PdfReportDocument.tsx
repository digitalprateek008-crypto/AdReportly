import React from 'react';
import { ComputedReportMetrics, ReportConfig } from '../types/report';
import {
  formatCurrencyPrecise,
  formatDateRangeLabel,
  formatDisplayDate,
  formatNumber,
  formatPercent,
  formatRoas,
} from '../utils/formatters';

interface PdfReportDocumentProps {
  config: ReportConfig;
  metrics: ComputedReportMetrics;
  pageRefs?: React.MutableRefObject<Array<HTMLElement | null>>;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  if (items.length === 0) return [[]];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function shortenLabel(text: string, max = 20): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export const PdfReportDocument: React.FC<PdfReportDocumentProps> = ({
  config,
  metrics,
  pageRefs,
}) => {
  const periodLabel =
    metrics.filteredDates.length > 0
      ? formatDateRangeLabel(metrics.filteredDates)
      : config.reportingDateLabel || 'Selected Period';

  const generatedOn = formatDisplayDate(new Date().toISOString().slice(0, 10));

  // First campaign page holds charts + up to 8 rows; overflow pages hold up to 16 rows
  const firstPageCampaigns = metrics.campaigns.slice(0, 8);
  const remainingCampaigns = metrics.campaigns.slice(8);
  const overflowPages =
    remainingCampaigns.length > 0 ? chunkArray(remainingCampaigns, 16) : [];

  const totalPages = 2 + overflowPages.length + 1;

  // Chart data for Page 1: Daily Spend vs Conversion Value (or top campaigns if single day)
  const chartPoints =
    metrics.dailySeries.length > 1
      ? metrics.dailySeries.slice(-8).map((d) => ({
          label: d.date.slice(5),
          spend: d.baseSpend,
          value: d.conversionValue,
        }))
      : metrics.campaigns.slice(0, 6).map((c) => ({
          label: shortenLabel(c.campaignName, 12),
          spend: c.baseSpend,
          value: c.conversionValue ?? 0,
        }));

  const maxChartVal = Math.max(
    1,
    ...chartPoints.flatMap((p) => [p.spend, p.value])
  );

  const primarySpendValue =
    config.gstApplicable && config.gstDisplayMode === 'including'
      ? metrics.totalSpendInclGst
      : metrics.baseSpend;

  const primarySpendLabel =
    !config.gstApplicable
      ? 'Total Advertising Spend'
      : config.gstDisplayMode === 'including'
        ? `Total Spend (Incl. ${config.gstRate}% GST)`
        : 'Advertising Spend (Excl. GST)';

  const topCampaign =
    metrics.campaigns.length > 0
      ? [...metrics.campaigns].sort(
          (a, b) => (b.results ?? 0) - (a.results ?? 0) || b.baseSpend - a.baseSpend
        )[0]
      : null;

  const bestEfficiencyCampaign =
    metrics.campaigns.filter((c) => c.costPerResult !== null && (c.results ?? 0) > 0)
      .length > 0
      ? [...metrics.campaigns]
          .filter((c) => c.costPerResult !== null && (c.results ?? 0) > 0)
          .sort((a, b) => (a.costPerResult ?? Infinity) - (b.costPerResult ?? Infinity))[0]
      : null;

  const setRef = (index: number) => (el: HTMLElement | null) => {
    if (pageRefs) {
      pageRefs.current[index] = el;
    }
  };

  // Pure hex styles throughout so html2canvas never encounters oklch()
  return (
    <div className="flex flex-col gap-8">
      {/* PAGE 1 — EXECUTIVE SUMMARY */}
      <article
        ref={setRef(0)}
        className="print-page bg-[#FFFFFF] border border-[#E5E7EB] p-10 sm:p-12 flex flex-col justify-between gap-8 min-h-[1080px]"
        style={{ backgroundColor: '#FFFFFF', color: '#111827' }}
      >
        <div className="flex flex-col gap-7">
          {/* Header */}
          <header
            className="flex items-start justify-between gap-6 pb-6"
            style={{ borderBottom: '2px solid #2563EB' }}
          >
            <div className="flex items-start gap-4">
              {config.clientLogoDataUrl && (
                <img
                  src={config.clientLogoDataUrl}
                  alt={`${config.businessName} logo`}
                  className="w-12 h-12 object-contain rounded border border-[#E5E7EB] bg-[#FFFFFF]"
                />
              )}
              <div className="flex flex-col gap-1">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: '#2563EB' }}
                >
                  AdReportly Performance Report · Meta Ads
                </span>
                <h2 className="text-[28px] leading-[34px] font-bold text-[#111827]">
                  {config.businessName || config.clientName}
                </h2>
                <p className="text-[13px] text-[#4B5563]">
                  {config.reportTitle} · Reporting Period: {periodLabel}
                </p>
              </div>
            </div>
            <div className="text-right flex flex-col items-end gap-1 shrink-0">
              {config.agencyLogoDataUrl && config.brandingMode === 'co-branded' && (
                <img
                  src={config.agencyLogoDataUrl}
                  alt={`${config.agencyName} logo`}
                  className="h-8 object-contain mb-1"
                />
              )}
              {config.agencyName && config.brandingMode === 'co-branded' && (
                <span className="text-[14px] font-semibold text-[#111827]">
                  {config.agencyName}
                </span>
              )}
              <span className="text-[12px] text-[#6A707E]">
                Platform: Meta Ads
              </span>
              <span className="text-[12px] text-[#6A707E]">
                Generated: {generatedOn}
              </span>
            </div>
          </header>

          {/* Executive Summary Prose */}
          <section className="flex flex-col gap-2">
            <h3 className="text-[16px] font-semibold text-[#111827]">
              1. Executive Summary
            </h3>
            <p className="text-[13px] leading-relaxed text-[#4B5563]">
              For the reporting period <strong>{periodLabel}</strong>, Meta Ads campaigns for{' '}
              <strong>{config.businessName || config.clientName}</strong> recorded{' '}
              <strong>{formatCurrencyPrecise(primarySpendValue, config.currency)}</strong> in{' '}
              {config.gstApplicable && config.gstDisplayMode === 'including'
                ? 'total spend (including GST)'
                : 'advertising spend'}
              {metrics.totalResults !== null ? (
                <>
                  , generating{' '}
                  <strong>
                    {formatNumber(metrics.totalResults, config.currency)}{' '}
                    {metrics.resultsLabel.toLowerCase()}
                  </strong>{' '}
                  at an overall cost per result of{' '}
                  <strong>
                    {formatCurrencyPrecise(metrics.costPerResult, config.currency)}
                  </strong>
                </>
              ) : null}
              .{' '}
              {metrics.totalConversionValue !== null && metrics.roasExclGst !== null ? (
                <>
                  Total attributed conversion value reached{' '}
                  <strong>
                    {formatCurrencyPrecise(metrics.totalConversionValue, config.currency)}
                  </strong>
                  , achieving a pre-GST ROAS of{' '}
                  <strong>{formatRoas(metrics.roasExclGst)}</strong>.
                </>
              ) : (
                'Conversion value was not included in this export.'
              )}
            </p>
          </section>

          {/* Primary KPI Cards */}
          <section className="grid grid-cols-3 gap-3">
            <div className="border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#6A707E]">
                {primarySpendLabel}
              </span>
              <span className="text-[20px] font-semibold text-[#111827] tabular-nums">
                {formatCurrencyPrecise(primarySpendValue, config.currency)}
              </span>
            </div>

            <div className="border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#6A707E]">
                Total {metrics.resultsLabel}
              </span>
              <span className="text-[20px] font-semibold text-[#111827] tabular-nums">
                {metrics.totalResults !== null
                  ? formatNumber(metrics.totalResults, config.currency)
                  : 'Not Available'}
              </span>
            </div>

            <div className="border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#6A707E]">
                Cost Per Result
              </span>
              <span className="text-[20px] font-semibold text-[#111827] tabular-nums">
                {formatCurrencyPrecise(metrics.costPerResult, config.currency)}
              </span>
            </div>

            <div className="border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#6A707E]">
                Conversion Value
              </span>
              <span className="text-[20px] font-semibold text-[#111827] tabular-nums">
                {formatCurrencyPrecise(metrics.totalConversionValue, config.currency)}
              </span>
            </div>

            <div
              className="border border-[#BFDBFE] rounded-lg p-4 flex flex-col gap-1 col-span-2"
              style={{ backgroundColor: '#EFF6FF' }}
            >
              <span className="text-[11px] font-medium text-[#003EA8]">
                Return on Ad Spend (ROAS · Excl. GST)
              </span>
              <div className="flex items-baseline gap-3">
                <span className="text-[20px] font-semibold text-[#2563EB] tabular-nums">
                  {formatRoas(metrics.roasExclGst)}
                </span>
                {config.gstApplicable &&
                  config.gstCostBasis === 'inclusive' &&
                  metrics.roasInclGst !== null && (
                    <span className="text-[12px] text-[#003EA8] tabular-nums">
                      ({formatRoas(metrics.roasInclGst)} incl. GST)
                    </span>
                  )}
              </div>
            </div>
          </section>

          {/* Financial & Delivery Breakdown */}
          <section className="grid grid-cols-2 gap-4">
            <div className="border border-[#E5E7EB] rounded-lg p-4 bg-[#F9FAFB] flex flex-col gap-2">
              <h4 className="text-[13px] font-semibold text-[#111827]">
                Financial Breakdown
              </h4>
              <div className="flex justify-between text-[12px]">
                <span className="text-[#6A707E]">Base Spend (Excl. GST)</span>
                <span className="font-medium text-[#111827] tabular-nums">
                  {formatCurrencyPrecise(metrics.baseSpend, config.currency)}
                </span>
              </div>
              {config.gstApplicable && config.gstDisplayMode !== 'excluding' && (
                <>
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#6A707E]">GST ({config.gstRate}%)</span>
                    <span className="font-medium text-[#111827] tabular-nums">
                      {formatCurrencyPrecise(metrics.gstAmount, config.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[12px] pt-1.5 border-t border-[#E5E7EB]">
                    <span className="font-semibold text-[#111827]">Total Incl. GST</span>
                    <span className="font-semibold text-[#2563EB] tabular-nums">
                      {formatCurrencyPrecise(metrics.totalSpendInclGst, config.currency)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="border border-[#E5E7EB] rounded-lg p-4 bg-[#F9FAFB] flex flex-col gap-2">
              <h4 className="text-[13px] font-semibold text-[#111827]">
                Delivery & Efficiency
              </h4>
              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <div className="text-[#6A707E]">Impressions</div>
                  <div className="font-medium text-[#111827] tabular-nums">
                    {formatNumber(metrics.totalImpressions, config.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6A707E]">Link Clicks</div>
                  <div className="font-medium text-[#111827] tabular-nums">
                    {formatNumber(metrics.totalLinkClicks, config.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6A707E]">CTR</div>
                  <div className="font-medium text-[#111827] tabular-nums">
                    {formatPercent(metrics.ctr)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6A707E]">CPC</div>
                  <div className="font-medium text-[#111827] tabular-nums">
                    {formatCurrencyPrecise(metrics.cpc, config.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6A707E]">CPM</div>
                  <div className="font-medium text-[#111827] tabular-nums">
                    {formatCurrencyPrecise(metrics.cpm, config.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6A707E]">
                    Reach{metrics.reachIsSummedWarning ? '*' : ''}
                  </div>
                  <div className="font-medium text-[#111827] tabular-nums">
                    {formatNumber(metrics.totalReach, config.currency)}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Chart: Spend vs Conversion Value */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#111827]">
                2. {metrics.dailySeries.length > 1 ? 'Daily' : 'Campaign'} Spend vs. Conversion Value
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-[#6A707E]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 inline-block rounded-sm"
                    style={{ backgroundColor: '#D1D5DB' }}
                  />
                  Base Spend
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#111827]">
                  <span
                    className="w-2.5 h-2.5 inline-block rounded-sm"
                    style={{ backgroundColor: '#2563EB' }}
                  />
                  Conversion Value
                </span>
              </div>
            </div>
            <div className="border border-[#E5E7EB] rounded-lg p-4">
              <svg
                viewBox="0 0 600 155"
                className="w-full h-36"
                role="img"
                aria-label="Spend vs conversion value bar chart"
              >
                <line x1="0" y1="125" x2="600" y2="125" stroke="#E5E7EB" strokeWidth="1" />
                <line x1="0" y1="75" x2="600" y2="75" stroke="#F3F4F6" strokeWidth="1" />
                <line x1="0" y1="25" x2="600" y2="25" stroke="#F3F4F6" strokeWidth="1" />
                {chartPoints.map((pt, idx) => {
                  const slotW = 600 / Math.max(1, chartPoints.length);
                  const centerX = slotW * idx + slotW / 2;
                  const barW = Math.min(26, slotW * 0.28);
                  const spendH = Math.max(2, (pt.spend / maxChartVal) * 105);
                  const valH = pt.value > 0 ? Math.max(2, (pt.value / maxChartVal) * 105) : 0;
                  return (
                    <g key={pt.label + idx}>
                      <rect
                        x={centerX - barW - 2}
                        y={125 - spendH}
                        width={barW}
                        height={spendH}
                        rx="2"
                        fill="#D1D5DB"
                      />
                      <rect
                        x={centerX + 2}
                        y={125 - valH}
                        width={barW}
                        height={valH}
                        rx="2"
                        fill="#2563EB"
                      />
                      <text
                        x={centerX}
                        y={144}
                        textAnchor="middle"
                        fill="#6A707E"
                        fontSize="10"
                        fontFamily="Inter, sans-serif"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>
        </div>

        <footer className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6A707E]">
          <span>{config.footerText}</span>
          <span className="tabular-nums">Page 1 of {totalPages}</span>
        </footer>
      </article>

      {/* PAGE 2 — CAMPAIGN PERFORMANCE + CHARTS */}
      <article
        ref={setRef(1)}
        className="print-page bg-[#FFFFFF] border border-[#E5E7EB] p-10 sm:p-12 flex flex-col justify-between gap-8 min-h-[1080px]"
        style={{ backgroundColor: '#FFFFFF', color: '#111827' }}
      >
        <div className="flex flex-col gap-6">
          <header className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
            <span className="text-[14px] font-semibold text-[#111827]">
              {config.businessName || config.clientName} — Campaign Performance
            </span>
            <span className="text-[12px] text-[#6A707E]">{periodLabel}</span>
          </header>

          {/* Campaign Table */}
          <section className="flex flex-col gap-3">
            <h3 className="text-[16px] font-semibold text-[#111827]">
              3. Campaign-wise Breakdown
            </h3>
            <div className="w-full border border-[#E5E7EB] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E]">
                      Campaign
                    </th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                      Spend
                    </th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                      {metrics.resultsLabel}
                    </th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                      CPR
                    </th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                      Conv. Value
                    </th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                      ROAS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-[12px]">
                  {firstPageCampaigns.map((c) => (
                    <tr key={c.campaignName}>
                      <td className="py-2.5 px-3 font-medium text-[#111827] max-w-[230px]">
                        {c.campaignName}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                        {formatCurrencyPrecise(c.baseSpend, config.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                        {c.results !== null
                          ? formatNumber(c.results, config.currency)
                          : 'Not Available'}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                        {formatCurrencyPrecise(c.costPerResult, config.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                        {formatCurrencyPrecise(c.conversionValue, config.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#2563EB] tabular-nums">
                        {formatRoas(c.roasExclGst)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Spend Distribution & ROAS Comparison */}
          <section className="grid grid-cols-2 gap-4">
            <div className="border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-3">
              <h4 className="text-[13px] font-semibold text-[#111827]">
                Spend Distribution (Top Campaigns)
              </h4>
              <div className="flex flex-col gap-2.5">
                {metrics.campaigns.slice(0, 5).map((c) => {
                  const pct =
                    metrics.baseSpend > 0 ? (c.baseSpend / metrics.baseSpend) * 100 : 0;
                  return (
                    <div key={c.campaignName} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#111827] truncate max-w-[180px]">
                          {c.campaignName}
                        </span>
                        <span className="text-[#6A707E] tabular-nums">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#F3F4F6] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB] rounded-full"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-3">
              <h4 className="text-[13px] font-semibold text-[#111827]">
                Campaign Results & ROAS Comparison
              </h4>
              <div className="flex flex-col gap-2.5">
                {metrics.campaigns.slice(0, 5).map((c) => {
                  const maxRoas = Math.max(
                    1,
                    ...metrics.campaigns.map((x) => x.roasExclGst ?? 0)
                  );
                  const barPct =
                    c.roasExclGst !== null ? (c.roasExclGst / maxRoas) * 100 : 0;
                  return (
                    <div key={c.campaignName} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#111827] truncate max-w-[160px]">
                          {c.campaignName}
                        </span>
                        <span className="font-medium text-[#2563EB] tabular-nums">
                          {c.results !== null ? `${c.results} res · ` : ''}
                          {formatRoas(c.roasExclGst)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#F3F4F6] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#60A5FA] rounded-full"
                          style={{ width: `${Math.min(100, barPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        <footer className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6A707E]">
          <span>{config.footerText}</span>
          <span className="tabular-nums">Page 2 of {totalPages}</span>
        </footer>
      </article>

      {/* OVERFLOW CAMPAIGN PAGES (if > 8 campaigns) */}
      {overflowPages.map((chunk, pageIdx) => {
        const pageNum = 3 + pageIdx;
        return (
          <article
            key={`overflow-${pageIdx}`}
            ref={setRef(2 + pageIdx)}
            className="print-page bg-[#FFFFFF] border border-[#E5E7EB] p-10 sm:p-12 flex flex-col justify-between gap-8 min-h-[1080px]"
            style={{ backgroundColor: '#FFFFFF', color: '#111827' }}
          >
            <div className="flex flex-col gap-6">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
                <span className="text-[14px] font-semibold text-[#111827]">
                  {config.businessName || config.clientName} — Campaign Breakdown (Continued)
                </span>
                <span className="text-[12px] text-[#6A707E]">{periodLabel}</span>
              </header>

              <div className="w-full border border-[#E5E7EB] rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                    <tr>
                      <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E]">
                        Campaign
                      </th>
                      <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                        Spend
                      </th>
                      <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                        {metrics.resultsLabel}
                      </th>
                      <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                        CPR
                      </th>
                      <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                        Conv. Value
                      </th>
                      <th className="py-2.5 px-3 text-[11px] font-semibold text-[#6A707E] text-right">
                        ROAS
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] text-[12px]">
                    {chunk.map((c) => (
                      <tr key={c.campaignName}>
                        <td className="py-2.5 px-3 font-medium text-[#111827] max-w-[230px]">
                          {c.campaignName}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                          {formatCurrencyPrecise(c.baseSpend, config.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                          {c.results !== null
                            ? formatNumber(c.results, config.currency)
                            : 'Not Available'}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                          {formatCurrencyPrecise(c.costPerResult, config.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#111827]">
                          {formatCurrencyPrecise(c.conversionValue, config.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-[#2563EB] tabular-nums">
                          {formatRoas(c.roasExclGst)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <footer className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6A707E]">
              <span>{config.footerText}</span>
              <span className="tabular-nums">
                Page {pageNum} of {totalPages}
              </span>
            </footer>
          </article>
        );
      })}

      {/* FINAL PAGE — PERFORMANCE INSIGHTS, GST & METHODOLOGY */}
      <article
        ref={setRef(2 + overflowPages.length)}
        className="print-page bg-[#FFFFFF] border border-[#E5E7EB] p-10 sm:p-12 flex flex-col justify-between gap-8 min-h-[1080px]"
        style={{ backgroundColor: '#FFFFFF', color: '#111827' }}
      >
        <div className="flex flex-col gap-7">
          <header className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
            <span className="text-[14px] font-semibold text-[#111827]">
              {config.businessName || config.clientName} — Performance Insights & Methodology
            </span>
            <span className="text-[12px] text-[#6A707E]">{periodLabel}</span>
          </header>

          {/* Key Performance Observations */}
          <section className="flex flex-col gap-3">
            <h3 className="text-[16px] font-semibold text-[#111827]">
              4. Key Performance Observations
            </h3>
            <ul className="flex flex-col gap-3 text-[13px] text-[#4B5563] leading-relaxed">
              {metrics.insights.map((ins) => (
                <li key={ins.id} className="border border-[#E5E7EB] rounded-lg p-3.5 bg-[#FFFFFF]">
                  <strong className="text-[#111827]">{ins.title}: </strong>
                  <span>{ins.detail}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Best Performer & Cost Efficiency */}
          {(topCampaign || bestEfficiencyCampaign) && (
            <section className="grid grid-cols-2 gap-4">
              {topCampaign && (
                <div className="border border-[#E5E7EB] rounded-lg p-4 bg-[#F9FAFB] flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#6A707E]">
                    Top Performing Campaign
                  </span>
                  <span className="text-[14px] font-semibold text-[#111827]">
                    {topCampaign.campaignName}
                  </span>
                  <span className="text-[12px] text-[#4B5563] tabular-nums">
                    {topCampaign.results !== null
                      ? `${formatNumber(topCampaign.results, config.currency)} ${metrics.resultsLabel.toLowerCase()} · `
                      : ''}
                    {formatCurrencyPrecise(topCampaign.baseSpend, config.currency)} spend
                  </span>
                </div>
              )}
              {bestEfficiencyCampaign && (
                <div className="border border-[#E5E7EB] rounded-lg p-4 bg-[#F9FAFB] flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#6A707E]">
                    Best Cost Efficiency
                  </span>
                  <span className="text-[14px] font-semibold text-[#111827]">
                    {bestEfficiencyCampaign.campaignName}
                  </span>
                  <span className="text-[12px] text-[#2563EB] font-medium tabular-nums">
                    {formatCurrencyPrecise(
                      bestEfficiencyCampaign.costPerResult,
                      config.currency
                    )}{' '}
                    cost per result
                  </span>
                </div>
              )}
            </section>
          )}

          {/* GST Breakdown */}
          {config.gstApplicable && config.showGstInPdf && (
            <section className="flex flex-col gap-3">
              <h3 className="text-[16px] font-semibold text-[#111827]">
                5. GST Billing Breakdown
              </h3>
              <div className="border border-[#E5E7EB] rounded-lg p-5 bg-[#F9FAFB] flex flex-col gap-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#6A707E]">Advertising Spend (Before GST)</span>
                  <span className="font-medium text-[#111827] tabular-nums">
                    {formatCurrencyPrecise(metrics.baseSpend, config.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6A707E]">
                    GST ({config.gstRate}% · Basis:{' '}
                    {config.gstCostBasis === 'exclusive'
                      ? 'Added to exclusive Meta spend'
                      : 'Extracted from GST-inclusive spend'}
                    )
                  </span>
                  <span className="font-medium text-[#111827] tabular-nums">
                    {formatCurrencyPrecise(metrics.gstAmount, config.currency)}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between text-[15px] font-semibold">
                  <span className="text-[#111827]">Total Amount (Including GST)</span>
                  <span className="text-[#2563EB] tabular-nums">
                    {formatCurrencyPrecise(metrics.totalSpendInclGst, config.currency)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Methodology & Disclaimer */}
          <section className="flex flex-col gap-2 pt-2 border-t border-[#E5E7EB]">
            <h3 className="text-[13px] font-semibold text-[#111827]">
              Reporting Methodology & Tax Disclaimer
            </h3>
            <p className="text-[11px] text-[#6A707E] leading-relaxed">
              All performance metrics (CTR, CPC, CPM, Cost Per Result, and ROAS) are aggregated
              directly from raw Meta Ads Manager row totals rather than averaging campaign-level
              ratios. Overall ROAS is calculated as Total Conversion Value divided by pre-GST
              Advertising Spend.{' '}
              {metrics.reachIsSummedWarning
                ? 'Reach figures represent the sum of reported row-level reach rather than deduplicated account-level reach. '
                : ''}
              GST figures are calculated using the reporting settings provided. Actual tax liability
              and input tax credit eligibility should be verified against the relevant tax invoice.
            </p>
          </section>
        </div>

        <footer className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6A707E]">
          <span>{config.footerText}</span>
          <span className="tabular-nums">
            Page {totalPages} of {totalPages}
          </span>
        </footer>
      </article>
    </div>
  );
};
