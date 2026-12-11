import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { ReportStepper } from '../components/ReportStepper';
import {
  AppRoute,
  CanonicalField,
  ColumnMapping,
  CurrencyCode,
  ParsedWorkbook,
} from '../types/report';
import { FIELD_DEFINITIONS } from '../utils/columnMapper';
import { formatDateRangeLabel } from '../utils/formatters';
import { extractSheetDateSummary, parseNumericCell } from '../utils/metricsEngine';

interface ColumnMappingPageProps {
  workbook: ParsedWorkbook;
  mapping: ColumnMapping;
  autoMatchedFields: CanonicalField[];
  detectedCurrency: CurrencyCode;
  onSelectSheet: (sheetName: string) => void;
  onUpdateMapping: (field: CanonicalField, header: string | null) => void;
  onNavigate: (route: AppRoute) => void;
  canAccessConfigure: boolean;
  canAccessAnalytics: boolean;
}

export const ColumnMappingPage: React.FC<ColumnMappingPageProps> = ({
  workbook,
  mapping,
  autoMatchedFields,
  detectedCurrency,
  onSelectSheet,
  onUpdateMapping,
  onNavigate,
  canAccessConfigure,
  canAccessAnalytics,
}) => {
  const sheet = workbook.sheets[workbook.selectedSheet];

  const dateSummary = useMemo(
    () => extractSheetDateSummary(sheet, mapping),
    [sheet, mapping]
  );

  const missingRequired = useMemo(() => {
    return FIELD_DEFINITIONS.filter((f) => f.required && !mapping[f.key]);
  }, [mapping]);

  const missingOptionalCount = useMemo(() => {
    return FIELD_DEFINITIONS.filter((f) => !f.required && !mapping[f.key]).length;
  }, [mapping]);

  const mappedCount = useMemo(() => {
    return FIELD_DEFINITIONS.filter((f) => Boolean(mapping[f.key])).length;
  }, [mapping]);

  const previewRows = useMemo(() => sheet.rows.slice(0, 6), [sheet.rows]);

  const canProceed = missingRequired.length === 0 && dateSummary.availableDates.length > 0;

  return (
    <div className="max-w-[1184px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      <ReportStepper
        currentStep={2}
        canAccessMapping={true}
        canAccessConfigure={canAccessConfigure && canProceed}
        canAccessAnalytics={canAccessAnalytics}
        onNavigate={onNavigate}
      />

      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold text-[#111827]">
            Data Preview & Column Mapping
          </h1>
          <p className="text-[14px] text-[#6A707E]">
            Source file: <span className="font-mono text-[13px] text-[#111827]">{workbook.fileName}</span>{' '}
            · {mappedCount} of {FIELD_DEFINITIONS.length} fields mapped.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {workbook.sheetNames.length > 1 && (
            <label className="flex items-center gap-2 text-[13px] text-[#4B5563]">
              <span>Worksheet:</span>
              <select
                value={workbook.selectedSheet}
                onChange={(e) => onSelectSheet(e.target.value)}
                className="px-2.5 py-2 rounded-md border border-[#E5E7EB] bg-white font-mono text-[12px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              >
                {workbook.sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name} ({workbook.sheets[name].rows.length} rows)
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            disabled={!canProceed}
            onClick={() => onNavigate('configure')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-[14px] font-medium"
          >
            <span>Continue to Configuration</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Validation Alert if required fields missing or dates unparseable */}
      {(!canProceed || sheet.duplicateRowsCount > 0 || dateSummary.invalidDateRows > 0) && (
        <div className="flex flex-col gap-2">
          {missingRequired.length > 0 && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-start gap-3 text-[#93000B]"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#BF0715]" />
              <div className="text-[13px]">
                <strong className="font-semibold">Required column(s) missing:</strong>{' '}
                {missingRequired.map((f) => f.label).join(', ')}. Please map them below before continuing.
              </div>
            </div>
          )}
          {missingRequired.length === 0 && dateSummary.availableDates.length === 0 && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-start gap-3 text-[#93000B]"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#BF0715]" />
              <div className="text-[13px]">
                <strong className="font-semibold">Unrecognized dates:</strong> No valid dates could be parsed from{' '}
                <span className="font-mono">{mapping.reportingDate}</span>. Choose the correct date column.
              </div>
            </div>
          )}
          {(sheet.duplicateRowsCount > 0 || dateSummary.invalidDateRows > 0) && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-start gap-3 text-[#6E3900]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#904D00]" />
              <div className="text-[13px]">
                {sheet.duplicateRowsCount > 0 && (
                  <span>
                    Detected {sheet.duplicateRowsCount} exact duplicate row(s) — these will be deduplicated automatically during calculation.{' '}
                  </span>
                )}
                {dateSummary.invalidDateRows > 0 && (
                  <span>
                    {dateSummary.invalidDateRows} row(s) have invalid date values and will be skipped.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Validation Summary Cards */}
      <section
        aria-label="Validation Summary"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
      >
        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-1">
          <span className="text-[12px] font-medium text-[#6A707E]">Rows Detected</span>
          <span className="text-[18px] font-semibold text-[#111827] tabular-nums">
            {sheet.rows.length} rows
          </span>
        </div>
        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-1">
          <span className="text-[12px] font-medium text-[#6A707E]">File Date Range</span>
          <span className="text-[15px] font-semibold text-[#111827] tabular-nums">
            {dateSummary.availableDates.length > 0
              ? formatDateRangeLabel(dateSummary.availableDates)
              : 'Not Detected'}
          </span>
        </div>
        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-1">
          <span className="text-[12px] font-medium text-[#6A707E]">Detected Currency</span>
          <span className="text-[18px] font-semibold text-[#111827]">{detectedCurrency}</span>
        </div>
        <div
          className={`border rounded-xl p-4 flex flex-col gap-1 ${
            missingOptionalCount > 0
              ? 'bg-[#FFFBEB] border-[#FDE68A]'
              : 'bg-[#ECFDF5] border-[#A7F3D0]'
          }`}
        >
          <span
            className={`text-[12px] font-medium ${
              missingOptionalCount > 0 ? 'text-[#6E3900]' : 'text-[#005320]'
            }`}
          >
            Optional Fields
          </span>
          <span
            className={`text-[15px] font-semibold ${
              missingOptionalCount > 0 ? 'text-[#6E3900]' : 'text-[#005320]'
            }`}
          >
            {missingOptionalCount === 0
              ? 'All matched'
              : `${missingOptionalCount} not in file`}
          </span>
        </div>
        <div
          className={`border rounded-xl p-4 flex flex-col gap-1 ${
            missingRequired.length > 0
              ? 'bg-[#FEF2F2] border-[#FECACA]'
              : 'bg-[#ECFDF5] border-[#A7F3D0]'
          }`}
        >
          <span
            className={`text-[12px] font-medium ${
              missingRequired.length > 0 ? 'text-[#93000B]' : 'text-[#005320]'
            }`}
          >
            Required Fields
          </span>
          <span
            className={`text-[18px] font-semibold tabular-nums ${
              missingRequired.length > 0 ? 'text-[#93000B]' : 'text-[#005320]'
            }`}
          >
            {missingRequired.length === 0 ? 'Ready' : `${missingRequired.length} missing`}
          </span>
        </div>
      </section>

      {/* Column Mapping Grid */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#E5E7EB]">
          <div>
            <h2 className="text-[18px] font-semibold text-[#111827]">Column Mapping</h2>
            <p className="text-[12px] text-[#6A707E]">
              Verify auto-detected Excel columns or manually select the matching column. Unmapped metrics show as &ldquo;Not Available&rdquo;.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#005320]">
            <CheckCircle2 className="w-4 h-4 text-[#006E2D]" />
            <span>{autoMatchedFields.length} auto-matched</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FIELD_DEFINITIONS.map((field) => {
            const currentVal = mapping[field.key] ?? '';
            const isAuto =
              Boolean(currentVal) && autoMatchedFields.includes(field.key);
            const isMissingRequired = field.required && !currentVal;

            return (
              <div
                key={field.key}
                className={`flex flex-col gap-1.5 p-3 rounded-lg border ${
                  isMissingRequired
                    ? 'border-[#FCA5A5] bg-[#FEF2F2]/60'
                    : !currentVal
                      ? 'border-[#E5E7EB] bg-[#F9FAFB]'
                      : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#111827]">
                    {field.label}
                    {field.required && <span className="text-[#BF0715] ml-0.5">*</span>}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      isMissingRequired
                        ? 'text-[#93000B]'
                        : isAuto
                          ? 'text-[#005320]'
                          : currentVal
                            ? 'text-[#003EA8]'
                            : 'text-[#6A707E]'
                    }`}
                  >
                    {isMissingRequired
                      ? 'Required'
                      : isAuto
                        ? 'Auto'
                        : currentVal
                          ? 'Manual'
                          : 'Not Available'}
                  </span>
                </div>
                <select
                  aria-label={`${field.label} column`}
                  value={currentVal}
                  onChange={(e) =>
                    onUpdateMapping(
                      field.key,
                      e.target.value === '' ? null : e.target.value
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[#E5E7EB] bg-white font-mono text-[12px] text-[#111827] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 focus:outline-none"
                >
                  <option value="">
                    {field.required
                      ? '-- Select required column --'
                      : '-- Not Available in Export --'}
                  </option>
                  {sheet.headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mapped Data Preview Table */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[#111827]">
            Mapped Data Preview (First {previewRows.length} Rows)
          </h2>
          <span className="text-[12px] text-[#6A707E]">
            Showing live values using current mapping
          </span>
        </div>

        <div className="w-full overflow-x-auto bg-white border border-[#E5E7EB] rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
              <tr>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">Reporting Date</th>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E]">Campaign Name</th>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  Amount Spent
                </th>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  Impressions
                </th>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  Link Clicks
                </th>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  Results
                </th>
                <th className="py-3 px-4 text-[12px] font-medium text-[#6A707E] text-right">
                  Conv. Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {previewRows.map((row, idx) => {
                const spendVal = mapping.amountSpent
                  ? parseNumericCell(row[mapping.amountSpent]).value
                  : null;
                const imprVal = mapping.impressions
                  ? parseNumericCell(row[mapping.impressions]).value
                  : null;
                const clicksVal = mapping.linkClicks
                  ? parseNumericCell(row[mapping.linkClicks]).value
                  : null;
                const resultsCol =
                  mapping.results || mapping.leads || mapping.websitePurchases;
                const resultsVal = resultsCol
                  ? parseNumericCell(row[resultsCol]).value
                  : null;
                const convVal = mapping.purchaseConversionValue
                  ? parseNumericCell(row[mapping.purchaseConversionValue]).value
                  : null;

                return (
                  <tr key={idx} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-4 font-mono text-[12px] text-[#6A707E] tabular-nums whitespace-nowrap">
                      {mapping.reportingDate
                        ? String(row[mapping.reportingDate] ?? '—')
                        : 'Not Mapped'}
                    </td>
                    <td className="py-3 px-4 text-[13px] font-medium text-[#111827] max-w-[260px] truncate">
                      {mapping.campaignName
                        ? String(row[mapping.campaignName] ?? 'Unnamed')
                        : 'Not Mapped'}
                    </td>
                    <td className="py-3 px-4 text-[13px] text-[#111827] text-right tabular-nums">
                      {spendVal !== null ? spendVal.toLocaleString('en-IN') : 'Not Available'}
                    </td>
                    <td className="py-3 px-4 text-[13px] text-[#111827] text-right tabular-nums">
                      {imprVal !== null ? imprVal.toLocaleString('en-IN') : 'Not Available'}
                    </td>
                    <td className="py-3 px-4 text-[13px] text-[#111827] text-right tabular-nums">
                      {clicksVal !== null ? clicksVal.toLocaleString('en-IN') : 'Not Available'}
                    </td>
                    <td className="py-3 px-4 text-[13px] text-[#111827] text-right tabular-nums">
                      {resultsVal !== null ? resultsVal.toLocaleString('en-IN') : 'Not Available'}
                    </td>
                    <td className="py-3 px-4 text-[13px] text-[#111827] text-right tabular-nums">
                      {convVal !== null ? convVal.toLocaleString('en-IN') : 'Not Available'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer Navigation */}
      <footer className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[14px] font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Upload</span>
        </button>
        <button
          type="button"
          disabled={!canProceed}
          onClick={() => onNavigate('configure')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-[14px] font-medium"
        >
          <span>Continue to Configuration</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
