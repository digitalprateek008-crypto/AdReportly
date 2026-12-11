import React, { useMemo } from 'react';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  FolderOpen,
  LayoutGrid,
  LineChart,
  Plus,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AgencySettings,
  AppRoute,
  ClientProfile,
  SavedReport,
  UploadRecord,
} from '../types/report';
import {
  formatCurrency,
  formatDisplayDate,
  formatFileSize,
  formatNumber,
  formatRoas,
} from '../utils/formatters';
import { generateSampleMetaAdsWorkbookBlob } from '../utils/excelParser';

interface OverviewPageProps {
  reports: SavedReport[];
  clients: ClientProfile[];
  recentUploads: UploadRecord[];
  settings: AgencySettings;
  onNavigate: (route: AppRoute) => void;
  onOpenReport: (report: SavedReport, view: 'analytics' | 'pdf') => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  reports,
  clients,
  recentUploads,
  settings,
  onNavigate,
  onOpenReport,
}) => {
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const summary = useMemo(() => {
    if (reports.length === 0) {
      return null;
    }
    const primaryCurrency = reports[0].config.currency || settings.defaultCurrency;
    const sameCurrencyReports = reports.filter(
      (r) => r.config.currency === primaryCurrency
    );
    const totalBaseSpend = sameCurrencyReports.reduce(
      (sum, r) => sum + r.metrics.baseSpend,
      0
    );
    const totalResults = sameCurrencyReports.reduce(
      (sum, r) => sum + (r.metrics.totalResults ?? 0),
      0
    );
    const hasResults = sameCurrencyReports.some((r) => r.metrics.totalResults !== null);
    const totalConvValue = sameCurrencyReports.reduce(
      (sum, r) => sum + (r.metrics.totalConversionValue ?? 0),
      0
    );
    const hasConvValue = sameCurrencyReports.some(
      (r) => r.metrics.totalConversionValue !== null
    );

    const avgCpr = hasResults && totalResults > 0 ? totalBaseSpend / totalResults : null;
    const avgRoas = hasConvValue && totalBaseSpend > 0 ? totalConvValue / totalBaseSpend : null;

    return {
      currency: primaryCurrency,
      reportCount: sameCurrencyReports.length,
      totalBaseSpend,
      totalResults: hasResults ? totalResults : null,
      avgCpr,
      totalConvValue: hasConvValue ? totalConvValue : null,
      avgRoas,
    };
  }, [reports, settings.defaultCurrency]);

  const activityData = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const buckets: Array<{ key: string; label: string; count: number; isCurrent: boolean }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        key,
        label: monthNames[d.getMonth()],
        count: 0,
        isCurrent: i === 0,
      });
    }
    for (const r of reports) {
      const k = r.createdAt.slice(0, 7);
      const bucket = buckets.find((b) => b.key === k);
      if (bucket) bucket.count += 1;
    }
    return buckets;
  }, [reports]);

  const handleDownloadSample = () => {
    const { blob, fileName } = generateSampleMetaAdsWorkbookBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1184px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] lg:text-[36px] leading-[34px] lg:leading-[44px] font-bold tracking-[-0.5px] text-[#111827]">
            {greeting}
          </h1>
          <p className="text-[16px] text-[#6A707E]">
            Your Meta Ads reporting studio, grounded strictly in uploaded campaign exports.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Report</span>
          </button>
        </div>
      </header>

      {/* 5 KPI Summary Cards */}
      <section aria-label="Key Performance Summary">
        {summary ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
            <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-medium text-[#6A707E]">Total Ad Spend</h2>
                <LayoutGrid className="w-4 h-4 text-[#2563EB]" />
              </div>
              <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
                {formatCurrency(summary.totalBaseSpend, summary.currency)}
              </p>
              <p className="text-[12px] text-[#6A707E]">
                Across {summary.reportCount} saved report{summary.reportCount === 1 ? '' : 's'}
              </p>
            </article>

            <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-medium text-[#6A707E]">Total Results</h2>
                <Users className="w-4 h-4 text-[#2563EB]" />
              </div>
              <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
                {summary.totalResults !== null
                  ? formatNumber(summary.totalResults, summary.currency)
                  : 'Not Available'}
              </p>
              <p className="text-[12px] text-[#6A707E]">
                {clients.length} saved client{clients.length === 1 ? '' : 's'}
              </p>
            </article>

            <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-medium text-[#6A707E]">Avg Cost Per Result</h2>
                <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
              </div>
              <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
                {summary.avgCpr !== null
                  ? formatCurrency(summary.avgCpr, summary.currency, 2)
                  : 'Not Available'}
              </p>
              <p className="text-[12px] text-[#6A707E]">Total Spend / Total Results</p>
            </article>

            <article className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-medium text-[#6A707E]">Total Conversion Value</h2>
                <TrendingUp className="w-4 h-4 text-[#2563EB]" />
              </div>
              <p className="text-[22px] font-semibold text-[#111827] tabular-nums">
                {summary.totalConvValue !== null
                  ? formatCurrency(summary.totalConvValue, summary.currency)
                  : 'Not Available'}
              </p>
              <p className="text-[12px] text-[#6A707E]">Attributed conversion revenue</p>
            </article>

            <article className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-medium text-[#003EA8]">Weighted ROAS</h2>
                <LineChart className="w-4 h-4 text-[#2563EB]" />
              </div>
              <p className="text-[22px] font-semibold text-[#2563EB] tabular-nums">
                {summary.avgRoas !== null ? formatRoas(summary.avgRoas) : 'Not Available'}
              </p>
              <p className="text-[12px] text-[#003EA8]">Pre-GST return on ad spend</p>
            </article>
          </div>
        ) : (
          <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-xl">
              <h2 className="text-[18px] font-semibold text-[#111827]">
                No reports generated yet
              </h2>
              <p className="text-[14px] text-[#4B5563] leading-relaxed">
                Upload an Excel (<span className="font-mono text-[13px]">.xlsx</span>,{' '}
                <span className="font-mono text-[13px]">.xls</span>) or{' '}
                <span className="font-mono text-[13px]">.csv</span> export from Meta Ads Manager to
                calculate performance metrics, configure GST, and export a client-ready PDF.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F3F4F6] text-[14px] font-medium whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#2563EB]" />
                <span>Download Sample Export</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-[14px] font-medium whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Meta Ads Export</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Recent Reports */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-[#111827]">Recent Reports</h2>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8]"
              >
                View all reports
              </button>
            </div>

            {reports.length > 0 ? (
              <div className="w-full overflow-x-auto bg-white border border-[#E5E7EB] rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                    <tr>
                      <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">
                        Client
                      </th>
                      <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">
                        Period
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                      >
                        Base Spend
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                      >
                        ROAS
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {reports.slice(0, 5).map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-[#F9FAFB] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col">
                            <span className="text-[14px] font-medium text-[#111827]">
                              {r.config.businessName || r.config.clientName}
                            </span>
                            <span className="text-[12px] text-[#6A707E]">
                              {r.config.reportTitle}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[13px] text-[#6A707E] tabular-nums whitespace-nowrap">
                          {r.config.reportingDateLabel}
                        </td>
                        <td className="py-3.5 px-4 text-[14px] text-[#111827] text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(r.metrics.baseSpend, r.config.currency)}
                        </td>
                        <td className="py-3.5 px-4 text-[13px] font-medium text-[#2563EB] text-right tabular-nums whitespace-nowrap">
                          {formatRoas(r.metrics.roasExclGst)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReport(r, 'analytics')}
                              className="px-2.5 py-1.5 rounded border border-[#E5E7EB] text-[12px] font-medium text-[#111827] hover:bg-[#F3F4F6]"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenReport(r, 'pdf')}
                              aria-label={`Open PDF preview for ${r.config.businessName}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#E5E7EB] text-[#4B5563] hover:text-[#2563EB] hover:border-[#2563EB]"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 text-center flex flex-col items-center gap-2">
                <FileSpreadsheet className="w-8 h-8 text-[#9CA3AF]" />
                <p className="text-[14px] font-medium text-[#111827]">
                  Your generated reports will appear here
                </p>
                <p className="text-[13px] text-[#6A707E]">
                  All processing happens locally in your browser. No data leaves your device.
                </p>
              </div>
            )}
          </section>

          {/* Reporting Activity Chart */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-semibold text-[#111827]">Reporting Activity</h2>
                <p className="text-[12px] text-[#6A707E]">
                  Client reports saved locally over the past 6 months
                </p>
              </div>
              <span className="text-[12px] font-medium text-[#003EA8] tabular-nums">
                {reports.length} total report{reports.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="w-full h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                  <XAxis
                    dataKey="label"
                    axisLine={{ stroke: '#E5E7EB' }}
                    tickLine={false}
                    tick={{ fill: '#6A707E', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6A707E', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F9FAFB' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Reports" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {activityData.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={entry.isCurrent ? '#2563EB' : '#BFDBFE'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right Column: Quick Actions + Recently Uploaded Files */}
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="text-[18px] font-semibold text-[#111827]">Quick Actions</h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="bg-white border border-[#E5E7EB] hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 rounded-xl p-4 flex items-center gap-4 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-md bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#111827]">
                    Upload Meta Ads Export
                  </p>
                  <p className="text-[12px] text-[#6A707E]">
                    Start from .xlsx, .xls, or .csv
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6A707E] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('clients')}
                className="bg-white border border-[#E5E7EB] hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 rounded-xl p-4 flex items-center gap-4 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-md bg-[#F9FAFB] border border-[#E5E7EB] text-[#4B5563] flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#111827]">Manage Clients</p>
                  <p className="text-[12px] text-[#6A707E]">
                    Save GST rate, currency & branding
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6A707E] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="bg-white border border-[#E5E7EB] hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 rounded-xl p-4 flex items-center gap-4 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-md bg-[#F9FAFB] border border-[#E5E7EB] text-[#4B5563] flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#111827]">
                    Configure Default GST
                  </p>
                  <p className="text-[12px] text-[#6A707E]">
                    Agency {settings.defaultGstRate}% tax & PDF footer defaults
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6A707E] shrink-0" />
              </button>
            </div>
          </section>

          <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Recently Uploaded Files
            </h2>
            {recentUploads.length > 0 ? (
              <ul className="divide-y divide-[#E5E7EB]">
                {recentUploads.slice(0, 5).map((u) => (
                  <li
                    key={u.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileSpreadsheet className="w-5 h-5 text-[#2563EB] shrink-0" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-mono text-[12px] text-[#111827] truncate">
                          {u.fileName}
                        </span>
                        <span className="text-[12px] text-[#6A707E] tabular-nums">
                          {formatFileSize(u.fileSize)} · {u.rowCount} rows ·{' '}
                          {formatDisplayDate(u.uploadedAt.slice(0, 10))}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[#6A707E]">
                No files uploaded in this browser yet. Upload an export or download our sample
                template to get started.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
