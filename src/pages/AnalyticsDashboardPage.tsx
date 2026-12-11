import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  FileText,
  Info,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ReportStepper } from '../components/ReportStepper';
import {
  AppRoute,
  ComputedCampaignRow,
  ComputedReportMetrics,
  ReportConfig,
} from '../types/report';
import {
  formatCurrencyPrecise,
  formatDateRangeLabel,
  formatNumber,
  formatPercent,
  formatRoas,
} from '../utils/formatters';

interface AnalyticsDashboardPageProps {
  config: ReportConfig;
  metrics: ComputedReportMetrics;
  onNavigate: (route: AppRoute) => void;
  isFromWorkflow: boolean;
}

type SortKey = 'baseSpend' | 'results' | 'costPerResult' | 'roasExclGst';

export const AnalyticsDashboardPage: React.FC<AnalyticsDashboardPageProps> = ({
  config,
  metrics,
  onNavigate,
  isFromWorkflow,
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('baseSpend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'costPerResult' ? 'asc' : 'desc');
    }
  };

  const sortedCampaigns = useMemo(() => {
    const list = [...metrics.campaigns];
    list.sort((a: ComputedCampaignRow, b: ComputedCampaignRow) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return list;
  }, [metrics.campaigns, sortKey, sortDir]);

  const periodLabel =
    metrics.filteredDates.length > 0
      ? formatDateRangeLabel(metrics.filteredDates)
      : config.reportingDateLabel;

  // Chart 1 data: Spend vs Conversion Value (daily if >1 day, else by campaign)
  const spendVsValueData = useMemo(() => {
    if (metrics.dailySeries.length > 1) {
      return metrics.dailySeries.map((d) => ({
        name: d.date.slice(5),
        spend: Math.round(d.baseSpend),
        value: Math.round(d.conversionValue),
      }));
    }
    return metrics.campaigns.slice(0, 8).map((c) => ({
      name: c.campaignName.length > 18 ? `${c.campaignName.slice(0, 17)}…` : c.campaignName,
      spend: Math.round(c.baseSpend),
      value: Math.round(c.conversionValue ?? 0),
    }));
  }, [metrics.dailySeries, metrics.campaigns]);

  // Chart 2 & 3 & 4 data: Campaign Spend, Results, ROAS
  const campaignChartData = useMemo(() => {
    return metrics.campaigns.slice(0, 8).map((c) => ({
      name: c.campaignName.length > 20 ? `${c.campaignName.slice(0, 19)}…` : c.campaignName,
      fullName: c.campaignName,
      spend: Math.round(c.baseSpend),
      results: c.results ?? 0,
      roas: c.roasExclGst !== null ? Number(c.roasExclGst.toFixed(2)) : 0,
    }));
  }, [metrics.campaigns]);

  const displaySpendMain =
    config.gstApplicable && config.gstDisplayMode === 'including'
      ? metrics.totalSpendInclGst
      : metrics.baseSpend;

  const displaySpendSub = !config.gstApplicable
    ? 'GST not applicable'
    : config.gstDisplayMode === 'including'
      ? `Includes ${config.gstRate}% GST (${formatCurrencyPrecise(metrics.baseSpend, config.currency)} base)`
      : config.gstDisplayMode === 'both'
        ? `${formatCurrencyPrecise(metrics.totalSpendInclGst, config.currency)} incl. ${config.gstRate}% GST`
        : `Excluding ${config.gstRate}% GST`;

  return (
    <div className="max-w-[1184px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      {isFromWorkflow && (
        <ReportStepper
          currentStep={4}
          canAccessMapping={true}
          canAccessConfigure={true}
          canAccessAnalytics={true}
          onNavigate={onNavigate}
        />
      )}

      {/* Report Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6A707E]">
            <span className="font-medium text-[#003EA8]">Analytics Ready</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Period: {periodLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{metrics.matchedRowsCount} rows aggregated</span>
          </div>
          <h1 className="text-[24px] font-semibold text-[#111827]">
            {config.businessName || config.clientName} — {config.reportTitle}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isFromWorkflow && (
            <button
              type="button"
              onClick={() => onNavigate('configure')}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[14px] font-medium"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Edit Settings</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('pdf')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium"
          >
            <FileText className="w-4 h-4" />
            <span>Preview & Download PDF</span>
          </button>
        </div>
      </header>

      {/* Data Warnings (if any) */}
      {metrics.warnings.length > 0 && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-start gap-3 text-[#6E3900]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#904D00]" />
          <div className="flex flex-col gap-1 text-[13px]">
            <span className="font-semibold">Data & Attribution Notes</span>
            <ul className="list-disc pl-4 flex flex-col gap-0.5">
              {metrics.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 5 TOP KPI CARDS */}
      <section aria-label="Primary KPIs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
          <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
            <span className="text-[12px] font-medium text-[#6A707E]">Total Ad Spend</span>
            <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
              {formatCurrencyPrecise(displaySpendMain, config.currency)}
            </p>
            <span className="text-[12px] text-[#6A707E]">{displaySpendSub}</span>
          </article>

          <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
            <span className="text-[12px] font-medium text-[#6A707E]">
              Total {metrics.resultsLabel}
            </span>
            <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
              {metrics.totalResults !== null
                ? formatNumber(metrics.totalResults, config.currency)
                : 'Not Available'}
            </p>
            <span className="text-[12px] text-[#6A707E]">
              Selected conversion metric
            </span>
          </article>

          <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
            <span className="text-[12px] font-medium text-[#6A707E]">
              Average Cost Per Result
            </span>
            <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
              {formatCurrencyPrecise(metrics.costPerResult, config.currency)}
            </p>
            <span className="text-[12px] text-[#6A707E]">
              Total Spend / Total {metrics.resultsLabel}
            </span>
          </article>

          <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
            <span className="text-[12px] font-medium text-[#6A707E]">Conversion Value</span>
            <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
              {formatCurrencyPrecise(metrics.totalConversionValue, config.currency)}
            </p>
            <span className="text-[12px] text-[#6A707E]">
              {metrics.totalConversionValue !== null
                ? 'Attributed conversion revenue'
                : 'Not mapped or unavailable'}
            </span>
          </article>

          <article className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 flex flex-col justify-between gap-2">
            <span className="text-[12px] font-medium text-[#003EA8]">ROAS (Excl. GST)</span>
            <p className="text-[22px] font-semibold text-[#2563EB] tabular-nums">
              {formatRoas(metrics.roasExclGst)}
            </p>
            <span className="text-[12px] text-[#003EA8] tabular-nums">
              {config.gstApplicable &&
              config.gstCostBasis === 'inclusive' &&
              metrics.roasInclGst !== null
                ? `${formatRoas(metrics.roasInclGst)} incl. GST`
                : metrics.roasExclGst !== null
                  ? `Value / Pre-GST Spend`
                  : 'Not Available'}
            </span>
          </article>
        </div>

        {/* Plain-English Metric Explanations */}
        {metrics.roasExclGst !== null && (
          <p className="mt-3 text-[13px] text-[#4B5563] flex items-center gap-2">
            <Info className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span>
              A ROAS of <strong className="text-[#111827]">{formatRoas(metrics.roasExclGst)}</strong>{' '}
              means that every {formatCurrencyPrecise(1, config.currency)} spent on advertising
              generated{' '}
              <strong className="text-[#111827]">
                {formatCurrencyPrecise(metrics.roasExclGst, config.currency)}
              </strong>{' '}
              in attributed conversion value (before GST).
            </span>
          </p>
        )}
      </section>

      {/* FINANCIAL BREAKDOWN (GST) */}
      {config.gstApplicable && config.gstDisplayMode !== 'excluding' && (
        <section
          aria-label="Financial Breakdown"
          className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB]">
            <div className="flex flex-col gap-1 pt-2 md:pt-0">
              <span className="text-[12px] font-medium text-[#6A707E]">
                Advertising Spend (Before GST)
              </span>
              <span className="text-[22px] font-semibold text-[#111827] tabular-nums">
                {formatCurrencyPrecise(metrics.baseSpend, config.currency)}
              </span>
              <span className="text-[12px] text-[#6A707E]">
                Cost basis:{' '}
                {config.gstCostBasis === 'exclusive'
                  ? 'Uploaded spend excl. GST'
                  : 'Extracted from GST-inclusive spend'}
              </span>
            </div>
            <div className="flex flex-col gap-1 pt-3 md:pt-0 md:pl-6">
              <span className="text-[12px] font-medium text-[#6A707E]">
                GST Amount ({config.gstRate}%)
              </span>
              <span className="text-[22px] font-semibold text-[#111827] tabular-nums">
                {formatCurrencyPrecise(metrics.gstAmount, config.currency)}
              </span>
              <span className="text-[12px] text-[#6A707E]">
                Applied once on base ad spend
              </span>
            </div>
            <div className="flex flex-col gap-1 pt-3 md:pt-0 md:pl-6">
              <span className="text-[12px] font-medium text-[#003EA8]">
                Total Amount (Including GST)
              </span>
              <span className="text-[22px] font-semibold text-[#2563EB] tabular-nums">
                {formatCurrencyPrecise(metrics.totalSpendInclGst, config.currency)}
              </span>
              <span className="text-[12px] text-[#6A707E]">Total billed media outlay</span>
            </div>
          </div>
        </section>
      )}

      {/* PERFORMANCE ANALYTICS STRIP */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-[18px] font-semibold text-[#111827]">
            Performance & Delivery Analytics
          </h2>
          <p className="text-[12px] text-[#6A707E]">
            All rates are recomputed directly from aggregate totals (CTR, CPC, and CPM use base ad spend).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6A707E]">Impressions</span>
            <p className="text-[17px] font-semibold text-[#111827] tabular-nums mt-1">
              {formatNumber(metrics.totalImpressions, config.currency)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6A707E]">
              Reach {metrics.reachIsSummedWarning ? '(Summed)' : ''}
            </span>
            <p className="text-[17px] font-semibold text-[#111827] tabular-nums mt-1">
              {formatNumber(metrics.totalReach, config.currency)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6A707E]">Link Clicks</span>
            <p className="text-[17px] font-semibold text-[#111827] tabular-nums mt-1">
              {formatNumber(metrics.totalLinkClicks, config.currency)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6A707E]">Click Rate (CTR)</span>
            <p className="text-[17px] font-semibold text-[#111827] tabular-nums mt-1">
              {formatPercent(metrics.ctr)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6A707E]">Cost Per Click (CPC)</span>
            <p className="text-[17px] font-semibold text-[#111827] tabular-nums mt-1">
              {formatCurrencyPrecise(metrics.cpc, config.currency)}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6A707E]">Cost Per 1k (CPM)</span>
            <p className="text-[17px] font-semibold text-[#111827] tabular-nums mt-1">
              {formatCurrencyPrecise(metrics.cpm, config.currency)}
            </p>
          </div>
        </div>

        {metrics.totalPurchases !== null && (
          <div className="pt-2 text-[13px] text-[#4B5563] flex flex-wrap items-center gap-4">
            <span>
              Website Purchases:{' '}
              <strong className="text-[#111827] tabular-nums">
                {formatNumber(metrics.totalPurchases, config.currency)}
              </strong>
            </span>
            <span>
              Cost Per Purchase:{' '}
              <strong className="text-[#111827] tabular-nums">
                {formatCurrencyPrecise(metrics.costPerPurchase, config.currency)}
              </strong>
            </span>
          </div>
        )}
      </section>

      {/* 4 CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Advertising Spend vs Conversion Value */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">
              1. Advertising Spend vs. Conversion Value
            </h2>
            <p className="text-[12px] text-[#6A707E]">
              {metrics.dailySeries.length > 1
                ? 'Daily pre-GST ad spend compared against attributed conversion value.'
                : 'Campaign-level ad spend compared against attributed conversion value.'}
            </p>
          </div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendVsValueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="spend" name="Base Spend" fill="#D1D5DB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="value" name="Conv. Value" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 2: Campaign-wise Spend */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">
              2. Campaign-wise Ad Spend
            </h2>
            <p className="text-[12px] text-[#6A707E]">
              Budget distribution across top campaigns (pre-GST spend).
            </p>
          </div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="spend" name="Base Spend" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 3: Campaign-wise Results */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">
              3. Campaign-wise {metrics.resultsLabel}
            </h2>
            <p className="text-[12px] text-[#6A707E]">
              Conversion volume contributed by each campaign.
            </p>
          </div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="results"
                  name={metrics.resultsLabel}
                  fill="#60A5FA"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 4: Campaign-wise ROAS */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">
              4. Campaign-wise ROAS (Pre-GST)
            </h2>
            <p className="text-[12px] text-[#6A707E]">
              Return on ad spend calculated as Conversion Value / Base Spend.
            </p>
          </div>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6A707E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => [`${Number(val ?? 0).toFixed(2)}x`, 'ROAS']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="roas" name="ROAS (x)" radius={[4, 4, 0, 0]}>
                  {campaignChartData.map((entry, idx) => (
                    <Cell
                      key={entry.fullName + idx}
                      fill={entry.roas >= 3 ? '#2563EB' : '#93C5FD'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* CAMPAIGN PERFORMANCE TABLE WITH SORTING */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Campaign Performance Breakdown
            </h2>
            <p className="text-[12px] text-[#6A707E]">
              Click column headers to sort by spend, results, cost per result, or ROAS.
            </p>
          </div>
          <span className="text-[12px] text-[#6A707E] tabular-nums">
            {sortedCampaigns.length} campaign{sortedCampaigns.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="w-full overflow-x-auto border border-[#E5E7EB] rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">
                  Campaign Name
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('baseSpend')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>Ad Spend</span>
                    <ArrowDownUp className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('results')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>{metrics.resultsLabel}</span>
                    <ArrowDownUp className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('costPerResult')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>Cost Per Result</span>
                    <ArrowDownUp className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  Conversion Value
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('roasExclGst')}
                    className="inline-flex items-center gap-1 hover:text-[#111827]"
                  >
                    <span>ROAS</span>
                    <ArrowDownUp className="w-3.5 h-3.5" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {sortedCampaigns.map((c) => (
                <tr key={c.campaignName} className="hover:bg-[#F9FAFB]">
                  <td className="py-3 px-4 text-[14px] font-medium text-[#111827]">
                    {c.campaignName}
                  </td>
                  <td className="py-3 px-4 text-[14px] text-[#111827] text-right tabular-nums">
                    {formatCurrencyPrecise(
                      config.gstApplicable && config.gstDisplayMode === 'including'
                        ? c.totalSpendInclGst
                        : c.baseSpend,
                      config.currency
                    )}
                  </td>
                  <td className="py-3 px-4 text-[14px] text-[#111827] text-right tabular-nums">
                    {c.results !== null
                      ? formatNumber(c.results, config.currency)
                      : 'Not Available'}
                  </td>
                  <td className="py-3 px-4 text-[14px] text-[#111827] text-right tabular-nums">
                    {formatCurrencyPrecise(c.costPerResult, config.currency)}
                  </td>
                  <td className="py-3 px-4 text-[14px] text-[#111827] text-right tabular-nums">
                    {formatCurrencyPrecise(c.conversionValue, config.currency)}
                  </td>
                  <td className="py-3 px-4 text-[14px] font-medium text-[#2563EB] text-right tabular-nums">
                    {formatRoas(c.roasExclGst)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AUTOMATIC INSIGHTS */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-[18px] font-semibold text-[#111827]">
            Automatic Performance Insights
          </h2>
          <p className="text-[12px] text-[#6A707E]">
            Data-driven observations derived strictly from the uploaded campaign export.
          </p>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {metrics.insights.map((ins) => (
            <li
              key={ins.id}
              className="p-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] flex items-start gap-3"
            >
              {ins.category === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-[#904D00] shrink-0 mt-0.5" />
              ) : ins.category === 'summary' ? (
                <TrendingUp className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              )}
              <div className="flex flex-col gap-0.5 text-[13px]">
                <strong className="text-[#111827]">{ins.title}</strong>
                <span className="text-[#4B5563] leading-relaxed">{ins.detail}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
