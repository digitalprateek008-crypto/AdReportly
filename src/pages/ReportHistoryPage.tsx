import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FilePlus2,
  History,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AppRoute, SavedReport } from '../types/report';
import {
  formatCurrencyPrecise,
  formatDateRangeLabel,
  formatDisplayDate,
  formatNumber,
  formatRoas,
} from '../utils/formatters';

interface ReportHistoryPageProps {
  reports: SavedReport[];
  onOpenReport: (report: SavedReport, view: 'analytics' | 'pdf') => void;
  onDeleteReport: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ReportHistoryPage: React.FC<ReportHistoryPageProps> = ({
  reports,
  onOpenReport,
  onDeleteReport,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const clientNames = useMemo(() => {
    const names = new Set<string>();
    reports.forEach((r) => {
      const name = r.config.businessName || r.config.clientName;
      if (name) names.add(name);
    });
    return Array.from(names).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      const name = r.config.businessName || r.config.clientName;
      if (clientFilter !== 'all' && name !== clientFilter) return false;
      if (!q) return true;
      const period =
        r.metrics.filteredDates.length > 0
          ? formatDateRangeLabel(r.metrics.filteredDates)
          : r.config.reportingDateLabel;
      return (
        name.toLowerCase().includes(q) ||
        r.config.reportTitle.toLowerCase().includes(q) ||
        period.toLowerCase().includes(q) ||
        r.createdAt.toLowerCase().includes(q)
      );
    });
  }, [reports, query, clientFilter]);

  return (
    <div className="max-w-[1184px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold text-[#111827]">Report History</h1>
          <p className="text-[14px] text-[#6A707E]">
            Search, inspect, and re-download all Meta Ads client reports stored locally in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Report</span>
        </button>
      </header>

      {/* Search & Filter */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md flex items-center">
          <Search className="w-4 h-4 text-[#6A707E] absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by client name or reporting date..."
            aria-label="Search report history"
            className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] placeholder:text-[#6A707E] focus:border-[#2563EB] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by client"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="all">All Clients ({reports.length})</option>
            {clientNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Table or Empty State */}
      {filteredReports.length > 0 ? (
        <section className="w-full overflow-x-auto bg-white border border-[#E5E7EB] rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">
                  Client Name
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">
                  Reporting Date
                </th>
                <th
                  scope="col"
                  className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                >
                  Total Spend
                </th>
                <th
                  scope="col"
                  className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                >
                  Results
                </th>
                <th
                  scope="col"
                  className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                >
                  ROAS
                </th>
                <th scope="col" className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">
                  Created
                </th>
                <th
                  scope="col"
                  className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredReports.map((r) => {
                const period =
                  r.metrics.filteredDates.length > 0
                    ? formatDateRangeLabel(r.metrics.filteredDates)
                    : r.config.reportingDateLabel;
                const spendVal =
                  r.config.gstApplicable && r.config.gstDisplayMode === 'including'
                    ? r.metrics.totalSpendInclGst
                    : r.metrics.baseSpend;

                return (
                  <tr key={r.id} className="hover:bg-[#F9FAFB] transition-colors">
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
                      {period}
                    </td>
                    <td className="py-3.5 px-4 text-[14px] text-[#111827] text-right tabular-nums whitespace-nowrap">
                      {formatCurrencyPrecise(spendVal, r.config.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-[14px] text-[#111827] text-right tabular-nums whitespace-nowrap">
                      {r.metrics.totalResults !== null
                        ? `${formatNumber(r.metrics.totalResults, r.config.currency)} ${r.metrics.resultsLabel}`
                        : 'Not Available'}
                    </td>
                    <td className="py-3.5 px-4 text-[13px] font-medium text-[#2563EB] text-right tabular-nums whitespace-nowrap">
                      {formatRoas(r.metrics.roasExclGst)}
                    </td>
                    <td className="py-3.5 px-4 text-[12px] text-[#6A707E] tabular-nums whitespace-nowrap">
                      {formatDisplayDate(r.createdAt.slice(0, 10))}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === r.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteReport(r.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#BF0715] text-white text-[12px] font-medium"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded border border-[#E5E7EB] text-[12px] text-[#4B5563]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenReport(r, 'analytics')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F3F4F6] text-[12px] font-medium"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReport(r, 'pdf')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E5E7EB] bg-white text-[#111827] hover:border-[#2563EB] hover:text-[#2563EB] text-[12px] font-medium"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete report for ${r.config.businessName}`}
                            onClick={() => setConfirmDeleteId(r.id)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#E5E7EB] text-[#6A707E] hover:text-[#BF0715] hover:border-[#FECACA] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : (
        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-10 text-center flex flex-col items-center gap-3">
          <History className="w-9 h-9 text-[#9CA3AF]" />
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="text-[16px] font-semibold text-[#111827]">
              {reports.length === 0 ? 'No saved reports yet' : 'No matching reports found'}
            </h2>
            <p className="text-[13px] text-[#6A707E]">
              {reports.length === 0
                ? 'Generate your first Meta Ads report to keep an offline history of client analytics and downloadable PDFs.'
                : 'Try clearing your search filter or selecting "All Clients".'}
            </p>
          </div>
          {reports.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-[13px] font-medium"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Create First Report</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
