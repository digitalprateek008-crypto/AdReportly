import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Info,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ReportStepper } from '../components/ReportStepper';
import {
  AgencySettings,
  AppRoute,
  ClientProfile,
  ColumnMapping,
  ConversionMetricChoice,
  CurrencyCode,
  DateFilterPreset,
  GstCostBasis,
  GstDisplayMode,
  ParsedWorkbook,
  ReportConfig,
} from '../types/report';
import {
  CURRENCY_META,
  formatCurrencyPrecise,
  formatDisplayDate,
  formatRoas,
} from '../utils/formatters';
import { getYesterdayInTimeZone } from '../utils/dateUtils';
import { computeReportMetrics } from '../utils/metricsEngine';

interface ReportConfigPageProps {
  workbook: ParsedWorkbook;
  mapping: ColumnMapping;
  config: ReportConfig;
  clients: ClientProfile[];
  settings: AgencySettings;
  onChangeConfig: (next: ReportConfig) => void;
  onApplyClient: (client: ClientProfile) => void;
  onGenerateReport: () => void;
  onNavigate: (route: AppRoute) => void;
  canAccessAnalytics: boolean;
}

export const ReportConfigPage: React.FC<ReportConfigPageProps> = ({
  workbook,
  mapping,
  config,
  clients,
  settings,
  onChangeConfig,
  onApplyClient,
  onGenerateReport,
  onNavigate,
  canAccessAnalytics,
}) => {
  const sheet = workbook.sheets[workbook.selectedSheet];

  const livePreview = useMemo(
    () => computeReportMetrics(sheet, mapping, config, settings.timeZone, true),
    [sheet, mapping, config, settings.timeZone]
  );

  const yesterdayIst = useMemo(
    () => getYesterdayInTimeZone(settings.timeZone),
    [settings.timeZone]
  );

  const update = (patch: Partial<ReportConfig>) => {
    onChangeConfig({ ...config, ...patch });
  };

  const handleLogoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'clientLogoDataUrl' | 'agencyLogoDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update({ [target]: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSelectAvailableDate = (isoDate: string) => {
    update({
      datePreset: 'custom',
      customStartDate: isoDate,
      customEndDate: isoDate,
    });
  };

  const handleSelectAllFileDates = () => {
    if (livePreview.availableDatesInFile.length === 0) return;
    update({
      datePreset: 'all_in_file',
      customStartDate: livePreview.availableDatesInFile[0],
      customEndDate:
        livePreview.availableDatesInFile[livePreview.availableDatesInFile.length - 1],
    });
  };

  const isReadyToGenerate =
    !livePreview.dateMismatchError &&
    livePreview.matchedRowsCount > 0 &&
    config.businessName.trim() !== '';

  return (
    <div className="max-w-[1184px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      <ReportStepper
        currentStep={3}
        canAccessMapping={true}
        canAccessConfigure={true}
        canAccessAnalytics={canAccessAnalytics}
        onNavigate={onNavigate}
      />

      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold text-[#111827]">Report Configuration</h1>
          <p className="text-[14px] text-[#6A707E]">
            Configure reporting date range, client details, primary conversion metric, and GST settings.
          </p>
        </div>
        <button
          type="button"
          disabled={!isReadyToGenerate}
          onClick={onGenerateReport}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-[14px] font-medium shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate Report</span>
        </button>
      </header>

      {/* Date Mismatch Warning */}
      {livePreview.dateMismatchError && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[#93000B]"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#BF0715]" />
            <div className="flex flex-col gap-1">
              <span className="text-[14px] font-semibold">
                Selected Date Not Found in Uploaded Export
              </span>
              <span className="text-[13px]">{livePreview.dateMismatchError}</span>
            </div>
          </div>
          {livePreview.availableDatesInFile.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleSelectAvailableDate(
                    livePreview.availableDatesInFile[
                      livePreview.availableDatesInFile.length - 1
                    ]
                  )
                }
                className="px-3 py-1.5 rounded-md bg-white border border-[#FCA5A5] text-[#93000B] hover:bg-[#FEE2E2] text-[12px] font-medium whitespace-nowrap"
              >
                Use Latest Date (
                {formatDisplayDate(
                  livePreview.availableDatesInFile[
                    livePreview.availableDatesInFile.length - 1
                  ]
                )}
                )
              </button>
              <button
                type="button"
                onClick={handleSelectAllFileDates}
                className="px-3 py-1.5 rounded-md bg-[#BF0715] text-white hover:bg-[#93000B] text-[12px] font-medium whitespace-nowrap"
              >
                Use All File Dates
              </button>
            </div>
          )}
        </div>
      )}

      {/* Two-Column Configuration Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Date Selection Card */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
              <div>
                <h2 className="text-[18px] font-semibold text-[#111827]">
                  Reporting Date Filter
                </h2>
                <p className="text-[12px] text-[#6A707E]">
                  Default is Yesterday in {settings.timeZone} ({formatDisplayDate(yesterdayIst)}).
                </p>
              </div>
              <span className="text-[12px] text-[#4B5563] tabular-nums inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{livePreview.availableDatesInFile.length} date(s) in file</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 p-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
              {(
                [
                  { id: 'yesterday', label: 'Yesterday' },
                  { id: 'today', label: 'Today' },
                  { id: 'last7days', label: 'Last 7 Days' },
                  { id: 'last30days', label: 'Last 30 Days' },
                  { id: 'all_in_file', label: 'All in File' },
                  { id: 'custom', label: 'Custom' },
                ] as Array<{ id: DateFilterPreset; label: string }>
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => update({ datePreset: preset.id })}
                  className={`py-2 px-2.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                    config.datePreset === preset.id
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#4B5563] hover:text-[#111827] hover:bg-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {config.datePreset === 'custom' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-[#111827]">Start Date</span>
                  <input
                    type="date"
                    value={config.customStartDate}
                    min={livePreview.availableDatesInFile[0]}
                    max={
                      livePreview.availableDatesInFile[
                        livePreview.availableDatesInFile.length - 1
                      ]
                    }
                    onChange={(e) => update({ customStartDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] tabular-nums focus:border-[#2563EB] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-[#111827]">End Date</span>
                  <input
                    type="date"
                    value={config.customEndDate}
                    min={livePreview.availableDatesInFile[0]}
                    max={
                      livePreview.availableDatesInFile[
                        livePreview.availableDatesInFile.length - 1
                      ]
                    }
                    onChange={(e) => update({ customEndDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] tabular-nums focus:border-[#2563EB] focus:outline-none"
                  />
                </label>
              </div>
            )}

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.aggregateSameDateRows}
                onChange={(e) => update({ aggregateSameDateRows: e.target.checked })}
                className="w-4 h-4 rounded border-[#D1D5DB] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span className="text-[13px] text-[#4B5563]">
                Aggregate multiple campaign / ad-set rows sharing the same reporting date
              </span>
            </label>
          </section>

          {/* Report Details & Client Info */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
              <h2 className="text-[18px] font-semibold text-[#111827]">Report Details</h2>
              {clients.length > 0 && (
                <label className="flex items-center gap-2 text-[12px] text-[#6A707E]">
                  <span>Load saved client:</span>
                  <select
                    value={config.clientId || ''}
                    onChange={(e) => {
                      const chosen = clients.find((c) => c.id === e.target.value);
                      if (chosen) onApplyClient(chosen);
                      else update({ clientId: undefined });
                    }}
                    className="px-2.5 py-1.5 rounded border border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
                  >
                    <option value="">-- Custom / New Client --</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.businessName} ({c.clientName})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Business Name <span className="text-[#BF0715]">*</span>
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g., Apex Dental Studio"
                  value={config.businessName}
                  onChange={(e) => update({ businessName: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">Client Contact Name</span>
                <input
                  type="text"
                  placeholder="e.g., Dr. Rohan Kapoor"
                  value={config.clientName}
                  onChange={(e) => update({ clientName: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Agency Name (Optional)
                </span>
                <input
                  type="text"
                  placeholder="e.g., GrowthPulse Digital"
                  value={config.agencyName}
                  onChange={(e) => update({ agencyName: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">Report Title</span>
                <input
                  type="text"
                  value={config.reportTitle}
                  onChange={(e) => update({ reportTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">Currency</span>
                <select
                  value={config.currency}
                  onChange={(e) => update({ currency: e.target.value as CurrencyCode })}
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                >
                  {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {CURRENCY_META[code].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Primary Conversion Metric
                </span>
                <select
                  value={config.conversionMetric}
                  onChange={(e) =>
                    update({
                      conversionMetric: e.target.value as ConversionMetricChoice,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="results">
                    Results {mapping.results ? `(${mapping.results})` : '(Not Mapped)'}
                  </option>
                  <option value="leads">
                    Leads {mapping.leads ? `(${mapping.leads})` : '(Fallback to Results)'}
                  </option>
                  <option value="websitePurchases">
                    Purchases{' '}
                    {mapping.websitePurchases
                      ? `(${mapping.websitePurchases})`
                      : '(Fallback to Results)'}
                  </option>
                  <option value="appInstalls">
                    App Installs{' '}
                    {mapping.appInstalls ? `(${mapping.appInstalls})` : '(Fallback to Results)'}
                  </option>
                  <option value="custom">Custom Column from File</option>
                </select>
              </label>

              {config.conversionMetric === 'custom' && (
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[12px] font-medium text-[#111827]">
                    Select Custom Conversion Column
                  </span>
                  <select
                    value={config.customConversionColumn || ''}
                    onChange={(e) =>
                      update({ customConversionColumn: e.target.value || null })
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white font-mono text-[12px] text-[#111827]"
                  >
                    <option value="">-- Choose Column --</option>
                    {sheet.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#111827]">
                  Conversion Value Source
                </span>
                <select
                  value={config.conversionValueSource}
                  onChange={(e) =>
                    update({
                      conversionValueSource: e.target.value as ReportConfig['conversionValueSource'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white font-mono text-[13px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="mapped">
                    Mapped Purchase Conversion Value (
                    {mapping.purchaseConversionValue || 'Not Available'})
                  </option>
                  <option value="custom_column">Choose Specific Column from File</option>
                  <option value="none">None / Not Applicable (Hide ROAS)</option>
                </select>
              </label>

              {config.conversionValueSource === 'custom_column' && (
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[12px] font-medium text-[#111827]">
                    Select Conversion Value Column
                  </span>
                  <select
                    value={config.customConversionValueColumn || ''}
                    onChange={(e) =>
                      update({ customConversionValueColumn: e.target.value || null })
                    }
                    className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white font-mono text-[12px] text-[#111827]"
                  >
                    <option value="">-- Choose Column --</option>
                    {sheet.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Optional Logos */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Client Logo (Optional)
                </span>
                <div className="flex items-center gap-3 p-2.5 rounded-md border border-dashed border-[#D1D5DB] bg-[#F9FAFB]">
                  {config.clientLogoDataUrl ? (
                    <img
                      src={config.clientLogoDataUrl}
                      alt="Client logo preview"
                      className="w-9 h-9 object-contain rounded bg-white border border-[#E5E7EB]"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded bg-white border border-[#E5E7EB] flex items-center justify-center text-[#9CA3AF]">
                      <Upload className="w-4 h-4" />
                    </div>
                  )}
                  <label className="cursor-pointer text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                    <span>{config.clientLogoDataUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      onChange={(e) => handleLogoUpload(e, 'clientLogoDataUrl')}
                      className="hidden"
                    />
                  </label>
                  {config.clientLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => update({ clientLogoDataUrl: undefined })}
                      className="ml-auto text-[11px] text-[#6A707E] hover:text-[#BF0715]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Agency Logo (Optional)
                </span>
                <div className="flex items-center gap-3 p-2.5 rounded-md border border-dashed border-[#D1D5DB] bg-[#F9FAFB]">
                  {config.agencyLogoDataUrl ? (
                    <img
                      src={config.agencyLogoDataUrl}
                      alt="Agency logo preview"
                      className="w-9 h-9 object-contain rounded bg-white border border-[#E5E7EB]"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded bg-white border border-[#E5E7EB] flex items-center justify-center text-[#9CA3AF]">
                      <Upload className="w-4 h-4" />
                    </div>
                  )}
                  <label className="cursor-pointer text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                    <span>{config.agencyLogoDataUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      onChange={(e) => handleLogoUpload(e, 'agencyLogoDataUrl')}
                      className="hidden"
                    />
                  </label>
                  {config.agencyLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => update({ agencyLogoDataUrl: undefined })}
                      className="ml-auto text-[11px] text-[#6A707E] hover:text-[#BF0715]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* GST Configuration Section */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h2 className="text-[18px] font-semibold text-[#111827]">GST Configuration</h2>
                <p className="text-[12px] text-[#6A707E]">
                  Configure Indian GST calculation basis and client report display. Never doubles tax.
                </p>
              </div>
              <span className="text-[12px] font-semibold text-[#003EA8] tabular-nums">
                {config.gstApplicable ? `GST ${config.gstRate}%` : 'GST Not Applicable'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* GST Applicable */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">GST Applicable</span>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        gstApplicable: true,
                        gstDisplayMode:
                          config.gstDisplayMode === 'excluding' ? 'both' : config.gstDisplayMode,
                      })
                    }
                    className={`py-1.5 px-3 rounded text-[12px] font-medium transition-colors ${
                      config.gstApplicable
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#6A707E] hover:text-[#111827]'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        gstApplicable: false,
                        gstDisplayMode: 'excluding',
                      })
                    }
                    className={`py-1.5 px-3 rounded text-[12px] font-medium transition-colors ${
                      !config.gstApplicable
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#6A707E] hover:text-[#111827]'
                    }`}
                  >
                    No (Not Applicable)
                  </button>
                </div>
              </div>

              {/* GST Rate */}
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">GST Rate (%)</span>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    disabled={!config.gstApplicable}
                    value={config.gstRate}
                    min={0}
                    max={50}
                    step={0.5}
                    onChange={(e) =>
                      update({ gstRate: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full px-3 py-2 pr-8 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] tabular-nums disabled:opacity-50 focus:border-[#2563EB] focus:outline-none"
                  />
                  <span className="absolute right-3 text-[14px] text-[#6A707E]">%</span>
                </div>
              </label>

              {/* Display Spend Option */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#111827]">
                  Reporting Display Mode
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
                  {(
                    [
                      { id: 'excluding', label: 'A. Excluding GST' },
                      { id: 'including', label: 'B. GST Included' },
                      { id: 'both', label: 'C. Show Both (Recommended)' },
                    ] as Array<{ id: GstDisplayMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!config.gstApplicable && opt.id !== 'excluding'}
                      onClick={() => update({ gstDisplayMode: opt.id })}
                      className={`py-2 px-3 rounded text-[12px] font-medium transition-colors disabled:opacity-40 ${
                        config.gstDisplayMode === opt.id
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#6A707E] hover:text-[#111827]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Uploaded Spend Cost Basis */}
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Uploaded Meta Ads Spend Is
                </span>
                <select
                  disabled={!config.gstApplicable}
                  value={config.gstCostBasis}
                  onChange={(e) => update({ gstCostBasis: e.target.value as GstCostBasis })}
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] disabled:opacity-50 focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="exclusive">Exclusive of GST (Add GST on top)</option>
                  <option value="inclusive">Inclusive of GST (Extract base spend)</option>
                </select>
              </label>

              {/* Show GST breakdown in PDF */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">
                  Show GST Breakdown in PDF
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
                  <button
                    type="button"
                    disabled={!config.gstApplicable}
                    onClick={() => update({ showGstInPdf: true })}
                    className={`py-1.5 px-3 rounded text-[12px] font-medium transition-colors disabled:opacity-40 ${
                      config.showGstInPdf && config.gstApplicable
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#6A707E] hover:text-[#111827]'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => update({ showGstInPdf: false })}
                    className={`py-1.5 px-3 rounded text-[12px] font-medium transition-colors ${
                      !config.showGstInPdf || !config.gstApplicable
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#6A707E] hover:text-[#111827]'
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Live Spend & GST Preview */}
        <aside className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4 sticky top-6">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[18px] font-semibold text-[#111827]">Spend & GST Preview</h2>
            <p className="text-[12px] text-[#6A707E]">
              Live calculation from {livePreview.matchedRowsCount} matched export row(s)
            </p>
          </div>

          <dl className="flex flex-col gap-3 pt-3 border-t border-[#E5E7EB]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[13px] text-[#6A707E]">Advertising Spend (Before GST)</dt>
              <dd className="text-[14px] font-medium text-[#111827] tabular-nums">
                {formatCurrencyPrecise(livePreview.baseSpend, config.currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[13px] text-[#6A707E]">
                GST Amount ({config.gstApplicable ? `${config.gstRate}%` : '0%'})
              </dt>
              <dd className="text-[14px] font-medium text-[#111827] tabular-nums">
                {formatCurrencyPrecise(livePreview.gstAmount, config.currency)}
              </dd>
            </div>
            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
              <dt className="text-[14px] font-semibold text-[#111827]">
                Total Amount (Incl. GST)
              </dt>
              <dd className="text-[18px] font-semibold text-[#2563EB] tabular-nums">
                {formatCurrencyPrecise(livePreview.totalSpendInclGst, config.currency)}
              </dd>
            </div>
          </dl>

          <dl className="flex flex-col gap-2 pt-3 border-t border-[#E5E7EB] text-[13px]">
            <div className="flex items-center justify-between">
              <dt className="text-[#6A707E]">{livePreview.resultsLabel}</dt>
              <dd className="font-medium text-[#111827] tabular-nums">
                {livePreview.totalResults !== null
                  ? livePreview.totalResults.toLocaleString('en-IN')
                  : 'Not Available'}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#6A707E]">ROAS (Excl. GST)</dt>
              <dd className="font-semibold text-[#2563EB] tabular-nums">
                {formatRoas(livePreview.roasExclGst)}
              </dd>
            </div>
            {config.gstApplicable && config.gstCostBasis === 'inclusive' && (
              <div className="flex items-center justify-between">
                <dt className="text-[#6A707E]">ROAS (Incl. GST)</dt>
                <dd className="font-medium text-[#111827] tabular-nums">
                  {formatRoas(livePreview.roasInclGst)}
                </dd>
              </div>
            )}
          </dl>

          <div className="bg-[#EFF6FF] rounded-lg p-3 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#003EA8] leading-relaxed">
              ROAS is calculated on pre-GST base ad spend by default. Conversion value is never
              modified by GST settings.
            </p>
          </div>

          <button
            type="button"
            disabled={!isReadyToGenerate}
            onClick={onGenerateReport}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-[14px] font-medium"
          >
            <span>Generate Report</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>

      {/* Footer Navigation */}
      <footer className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => onNavigate('mapping')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[14px] font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Column Mapping</span>
        </button>
      </footer>
    </div>
  );
};
