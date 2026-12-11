import { useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';
import { ClientManagementPage } from './pages/ClientManagementPage';
import { ColumnMappingPage } from './pages/ColumnMappingPage';
import { HelpPage } from './pages/HelpPage';
import { OverviewPage } from './pages/OverviewPage';
import { PdfReportPreviewPage } from './pages/PdfReportPreviewPage';
import { ReportConfigPage } from './pages/ReportConfigPage';
import { ReportHistoryPage } from './pages/ReportHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { UploadPage } from './pages/UploadPage';
import {
  AgencySettings,
  AppRoute,
  CanonicalField,
  ClientProfile,
  ColumnMapping,
  ComputedReportMetrics,
  CurrencyCode,
  ParsedWorkbook,
  ReportConfig,
  SavedReport,
  UploadRecord,
} from './types/report';
import {
  autoDetectColumnMapping,
  detectCurrencyFromHeaders,
} from './utils/columnMapper';
import { getYesterdayInTimeZone } from './utils/dateUtils';
import { formatDateRangeLabel } from './utils/formatters';
import { computeReportMetrics } from './utils/metricsEngine';
import {
  clearAllStoredData,
  DEFAULT_AGENCY_SETTINGS,
  loadAgencySettings,
  loadClients,
  loadRecentUploads,
  loadSavedReports,
  saveAgencySettings,
  saveClients,
  saveRecentUploads,
  saveSavedReports,
} from './utils/storage';

function buildInitialConfig(
  settings: AgencySettings,
  detectedCurrency?: CurrencyCode | null
): ReportConfig {
  const yesterday = getYesterdayInTimeZone(settings.timeZone);
  return {
    clientName: '',
    businessName: '',
    agencyName: settings.agencyName,
    reportTitle: 'Meta Ads Performance Report',
    reportingDateLabel: yesterday,
    datePreset: 'yesterday',
    customStartDate: yesterday,
    customEndDate: yesterday,
    conversionMetric: 'results',
    customConversionColumn: null,
    conversionValueSource: 'mapped',
    customConversionValueColumn: null,
    currency: detectedCurrency || settings.defaultCurrency,
    gstApplicable: settings.defaultGstApplicable,
    gstRate: settings.defaultGstRate,
    gstDisplayMode: settings.defaultGstDisplayMode,
    gstCostBasis: settings.defaultGstCostBasis,
    showGstInPdf: true,
    agencyLogoDataUrl: settings.agencyLogoDataUrl,
    footerText: settings.footerText,
    aggregateSameDateRows: true,
    brandingMode: 'co-branded',
  };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('overview');

  // Persisted state
  const [settings, setSettings] = useState<AgencySettings>(() => loadAgencySettings());
  const [clients, setClients] = useState<ClientProfile[]>(() => loadClients());
  const [savedReports, setSavedReports] = useState<SavedReport[]>(() => loadSavedReports());
  const [recentUploads, setRecentUploads] = useState<UploadRecord[]>(() =>
    loadRecentUploads()
  );

  // Active report creation pipeline state
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [autoMatchedFields, setAutoMatchedFields] = useState<CanonicalField[]>([]);
  const [detectedCurrency, setDetectedCurrency] = useState<CurrencyCode>('INR');
  const [reportConfig, setReportConfig] = useState<ReportConfig>(() =>
    buildInitialConfig(loadAgencySettings())
  );
  const [activeMetrics, setActiveMetrics] = useState<ComputedReportMetrics | null>(null);
  const [viewingSavedReport, setViewingSavedReport] = useState<SavedReport | null>(null);

  const handleWorkbookLoaded = (wb: ParsedWorkbook) => {
    const sheet = wb.sheets[wb.selectedSheet];
    const { mapping: detectedMap, autoMatched } = autoDetectColumnMapping(sheet.headers);
    const currencyFound = detectCurrencyFromHeaders(sheet.headers, sheet.rows);

    setWorkbook(wb);
    setMapping(detectedMap);
    setAutoMatchedFields(autoMatched);
    setDetectedCurrency(currencyFound || settings.defaultCurrency);
    setActiveMetrics(null);
    setViewingSavedReport(null);

    // Derive sensible client/business name from filename if blank
    const baseFileTitle = wb.fileName
      .replace(/\.(xlsx|xls|csv)$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();

    setReportConfig((prev) => ({
      ...buildInitialConfig(settings, currencyFound),
      businessName: prev.businessName || baseFileTitle || 'Client Account',
      clientName: prev.clientName || 'Client Stakeholder',
      conversionMetric: detectedMap.results
        ? 'results'
        : detectedMap.leads
          ? 'leads'
          : detectedMap.websitePurchases
            ? 'websitePurchases'
            : detectedMap.appInstalls
              ? 'appInstalls'
              : 'results',
      conversionValueSource: detectedMap.purchaseConversionValue ? 'mapped' : 'none',
    }));

    const uploadEntry: UploadRecord = {
      id: `upload_${Date.now()}`,
      fileName: wb.fileName,
      fileSize: wb.fileSize,
      rowCount: sheet.rows.length,
      uploadedAt: wb.uploadedAt,
    };
    const nextUploads = [uploadEntry, ...recentUploads].slice(0, 10);
    setRecentUploads(nextUploads);
    saveRecentUploads(nextUploads);
  };

  const handleSelectSheet = (sheetName: string) => {
    if (!workbook || !workbook.sheets[sheetName]) return;
    const sheet = workbook.sheets[sheetName];
    const { mapping: detectedMap, autoMatched } = autoDetectColumnMapping(sheet.headers);
    const currencyFound = detectCurrencyFromHeaders(sheet.headers, sheet.rows);
    setWorkbook({ ...workbook, selectedSheet: sheetName });
    setMapping(detectedMap);
    setAutoMatchedFields(autoMatched);
    if (currencyFound) setDetectedCurrency(currencyFound);
  };

  const handleClearWorkbook = () => {
    setWorkbook(null);
    setMapping(null);
    setAutoMatchedFields([]);
    setActiveMetrics(null);
  };

  const handleUpdateMapping = (field: CanonicalField, header: string | null) => {
    if (!mapping) return;
    setMapping({ ...mapping, [field]: header });
  };

  const handleApplyClient = (client: ClientProfile) => {
    setReportConfig((prev) => ({
      ...prev,
      clientId: client.id,
      clientName: client.clientName,
      businessName: client.businessName,
      currency: client.currency,
      gstApplicable: client.gstApplicable,
      gstRate: client.gstRate,
      gstDisplayMode: client.gstDisplayMode,
      gstCostBasis: client.gstCostBasis,
      showGstInPdf: client.showGstInPdf,
      conversionMetric: client.defaultConversionMetric,
      brandingMode: client.brandingMode,
      clientLogoDataUrl: client.logoDataUrl,
    }));
  };

  const handleGenerateReport = () => {
    if (!workbook || !mapping) return;
    const sheet = workbook.sheets[workbook.selectedSheet];
    const computed = computeReportMetrics(
      sheet,
      mapping,
      reportConfig,
      settings.timeZone,
      true
    );
    if (computed.dateMismatchError || computed.matchedRowsCount === 0) return;

    const finalConfig: ReportConfig = {
      ...reportConfig,
      reportingDateLabel: formatDateRangeLabel(computed.filteredDates),
    };

    const newReport: SavedReport = {
      id: `rep_${Date.now()}`,
      createdAt: new Date().toISOString(),
      fileName: workbook.fileName,
      config: finalConfig,
      metrics: computed,
    };

    const nextReports = [newReport, ...savedReports];
    setSavedReports(nextReports);
    saveSavedReports(nextReports);

    setReportConfig(finalConfig);
    setActiveMetrics(computed);
    setViewingSavedReport(null);
    setRoute('analytics');
  };

  const handleOpenSavedReport = (report: SavedReport, view: 'analytics' | 'pdf') => {
    setViewingSavedReport(report);
    setRoute(view);
  };

  const handleDeleteReport = (id: string) => {
    const next = savedReports.filter((r) => r.id !== id);
    setSavedReports(next);
    saveSavedReports(next);
    if (viewingSavedReport?.id === id) {
      setViewingSavedReport(null);
    }
  };

  const handleSaveClient = (client: ClientProfile) => {
    const exists = clients.some((c) => c.id === client.id);
    const next = exists
      ? clients.map((c) => (c.id === client.id ? client : c))
      : [client, ...clients];
    setClients(next);
    saveClients(next);
  };

  const handleDeleteClient = (id: string) => {
    const next = clients.filter((c) => c.id !== id);
    setClients(next);
    saveClients(next);
  };

  const handleSaveSettings = (next: AgencySettings) => {
    setSettings(next);
    saveAgencySettings(next);
    setReportConfig((prev) => ({
      ...prev,
      agencyName: next.agencyName,
      agencyLogoDataUrl: next.agencyLogoDataUrl,
      footerText: next.footerText,
    }));
  };

  const handleClearAllData = () => {
    clearAllStoredData();
    setSettings(DEFAULT_AGENCY_SETTINGS);
    setClients([]);
    setSavedReports([]);
    setRecentUploads([]);
    setViewingSavedReport(null);
    setActiveMetrics(null);
    setWorkbook(null);
    setMapping(null);
    setRoute('overview');
  };

  const canAccessConfigure = useMemo(() => {
    if (!workbook || !mapping) return false;
    return Boolean(mapping.reportingDate && mapping.amountSpent && mapping.campaignName);
  }, [workbook, mapping]);

  const currentDisplayConfig = viewingSavedReport ? viewingSavedReport.config : reportConfig;
  const currentDisplayMetrics = viewingSavedReport ? viewingSavedReport.metrics : activeMetrics;
  const isFromWorkflow = !viewingSavedReport && Boolean(activeMetrics);

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute === 'upload') {
      setViewingSavedReport(null);
    }
    setRoute(nextRoute);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-[#111827]">
      <Sidebar currentRoute={route} onNavigate={handleNavigate} settings={settings} />

      <main className="flex-1 min-w-0 bg-white">
        {route === 'overview' && (
          <OverviewPage
            reports={savedReports}
            clients={clients}
            recentUploads={recentUploads}
            settings={settings}
            onNavigate={handleNavigate}
            onOpenReport={handleOpenSavedReport}
          />
        )}

        {route === 'upload' && (
          <UploadPage
            workbook={workbook}
            onWorkbookLoaded={handleWorkbookLoaded}
            onClearWorkbook={handleClearWorkbook}
            onNavigate={handleNavigate}
            canAccessConfigure={canAccessConfigure}
            canAccessAnalytics={Boolean(activeMetrics)}
          />
        )}

        {route === 'mapping' && workbook && mapping && (
          <ColumnMappingPage
            workbook={workbook}
            mapping={mapping}
            autoMatchedFields={autoMatchedFields}
            detectedCurrency={detectedCurrency}
            onSelectSheet={handleSelectSheet}
            onUpdateMapping={handleUpdateMapping}
            onNavigate={handleNavigate}
            canAccessConfigure={canAccessConfigure}
            canAccessAnalytics={Boolean(activeMetrics)}
          />
        )}

        {route === 'configure' && workbook && mapping && (
          <ReportConfigPage
            workbook={workbook}
            mapping={mapping}
            config={reportConfig}
            clients={clients}
            settings={settings}
            onChangeConfig={setReportConfig}
            onApplyClient={handleApplyClient}
            onGenerateReport={handleGenerateReport}
            onNavigate={handleNavigate}
            canAccessAnalytics={Boolean(activeMetrics)}
          />
        )}

        {route === 'analytics' && currentDisplayMetrics && (
          <AnalyticsDashboardPage
            config={currentDisplayConfig}
            metrics={currentDisplayMetrics}
            onNavigate={handleNavigate}
            isFromWorkflow={isFromWorkflow}
          />
        )}

        {route === 'pdf' && currentDisplayMetrics && (
          <PdfReportPreviewPage
            config={currentDisplayConfig}
            metrics={currentDisplayMetrics}
            onNavigate={handleNavigate}
            isFromWorkflow={isFromWorkflow}
          />
        )}

        {route === 'history' && (
          <ReportHistoryPage
            reports={savedReports}
            onOpenReport={handleOpenSavedReport}
            onDeleteReport={handleDeleteReport}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'clients' && (
          <ClientManagementPage
            clients={clients}
            reports={savedReports}
            settings={settings}
            onSaveClient={handleSaveClient}
            onDeleteClient={handleDeleteClient}
          />
        )}

        {route === 'settings' && (
          <SettingsPage
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onClearAllData={handleClearAllData}
          />
        )}

        {route === 'help' && <HelpPage onNavigate={handleNavigate} />}
      </main>
    </div>
  );
}
