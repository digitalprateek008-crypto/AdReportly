export type CanonicalField =
  | 'reportingDate'
  | 'campaignName'
  | 'adSetName'
  | 'adName'
  | 'amountSpent'
  | 'impressions'
  | 'reach'
  | 'linkClicks'
  | 'ctr'
  | 'cpc'
  | 'cpm'
  | 'results'
  | 'resultType'
  | 'costPerResult'
  | 'websitePurchases'
  | 'leads'
  | 'appInstalls'
  | 'purchaseConversionValue'
  | 'purchaseRoas';

export type ColumnMapping = Record<CanonicalField, string | null>;

export interface FieldDefinition {
  key: CanonicalField;
  label: string;
  required: boolean;
  category: 'core' | 'delivery' | 'conversion' | 'revenue';
  description: string;
}

export interface SheetData {
  name: string;
  headers: string[];
  rows: Record<string, unknown>[];
  blankRowsSkipped: number;
  duplicateRowsCount: number;
}

export interface ParsedWorkbook {
  fileName: string;
  fileSize: number;
  sheetNames: string[];
  selectedSheet: string;
  sheets: Record<string, SheetData>;
  uploadedAt: string;
}

export type CurrencyCode = 'INR' | 'USD' | 'AED' | 'GBP' | 'EUR';

export type ConversionMetricChoice =
  | 'results'
  | 'leads'
  | 'websitePurchases'
  | 'appInstalls'
  | 'custom';

export type DateFilterPreset =
  | 'yesterday'
  | 'today'
  | 'last7days'
  | 'last30days'
  | 'custom'
  | 'all_in_file';

export type GstDisplayMode = 'excluding' | 'including' | 'both';
export type GstCostBasis = 'exclusive' | 'inclusive';

export interface ClientProfile {
  id: string;
  clientName: string;
  businessName: string;
  industry: string;
  gstApplicable: boolean;
  gstRate: number;
  gstDisplayMode: GstDisplayMode;
  gstCostBasis: GstCostBasis;
  showGstInPdf: boolean;
  currency: CurrencyCode;
  defaultConversionMetric: ConversionMetricChoice;
  brandingMode: 'co-branded' | 'white-label';
  logoDataUrl?: string;
  updatedAt: string;
}

export interface AgencySettings {
  agencyName: string;
  userName: string;
  userRole: string;
  timeZone: string;
  agencyLogoDataUrl?: string;
  footerText: string;
  defaultGstApplicable: boolean;
  defaultGstRate: number;
  defaultCurrency: CurrencyCode;
  defaultGstDisplayMode: GstDisplayMode;
  defaultGstCostBasis: GstCostBasis;
}

export interface ReportConfig {
  clientId?: string;
  clientName: string;
  businessName: string;
  agencyName: string;
  reportTitle: string;
  reportingDateLabel: string;
  datePreset: DateFilterPreset;
  customStartDate: string;
  customEndDate: string;
  conversionMetric: ConversionMetricChoice;
  customConversionColumn?: string | null;
  conversionValueSource: 'mapped' | 'custom_column' | 'none';
  customConversionValueColumn?: string | null;
  currency: CurrencyCode;
  gstApplicable: boolean;
  gstRate: number;
  gstDisplayMode: GstDisplayMode;
  gstCostBasis: GstCostBasis;
  showGstInPdf: boolean;
  clientLogoDataUrl?: string;
  agencyLogoDataUrl?: string;
  footerText: string;
  aggregateSameDateRows: boolean;
  brandingMode: 'co-branded' | 'white-label';
}

export interface ComputedCampaignRow {
  campaignName: string;
  rowCount: number;
  adSetCount: number;
  baseSpend: number;
  gstAmount: number;
  totalSpendInclGst: number;
  results: number | null;
  resultType: string;
  costPerResult: number | null;
  purchases: number | null;
  costPerPurchase: number | null;
  impressions: number | null;
  reach: number | null;
  linkClicks: number | null;
  ctr: number | null;
  cpc: number | null;
  cpm: number | null;
  conversionValue: number | null;
  roasExclGst: number | null;
  roasInclGst: number | null;
  reportedPurchaseRoas: number | null;
}

export interface ComputedDailyPoint {
  date: string;
  baseSpend: number;
  conversionValue: number;
  results: number;
  impressions: number;
  linkClicks: number;
}

export interface ReportInsight {
  id: string;
  category: 'top-performer' | 'efficiency' | 'warning' | 'summary';
  title: string;
  detail: string;
}

export interface ComputedReportMetrics {
  matchedRowsCount: number;
  duplicateRowsRemoved: number;
  filteredDates: string[];
  availableDatesInFile: string[];
  targetDateRange: { start: string; end: string } | null;
  dateMismatchError: string | null;
  totalRawSpend: number;
  baseSpend: number;
  gstAmount: number;
  totalSpendInclGst: number;
  totalResults: number | null;
  resultsLabel: string;
  costPerResult: number | null;
  totalPurchases: number | null;
  costPerPurchase: number | null;
  totalImpressions: number | null;
  totalReach: number | null;
  reachIsSummedWarning: boolean;
  totalLinkClicks: number | null;
  ctr: number | null;
  cpc: number | null;
  cpm: number | null;
  totalConversionValue: number | null;
  hasMissingConversionValueRows: boolean;
  missingConversionValueRowCount: number;
  roasExclGst: number | null;
  roasInclGst: number | null;
  reportedPurchaseRoasWeighted: number | null;
  campaigns: ComputedCampaignRow[];
  dailySeries: ComputedDailyPoint[];
  insights: ReportInsight[];
  warnings: string[];
}

export interface SavedReport {
  id: string;
  createdAt: string;
  fileName: string;
  config: ReportConfig;
  metrics: ComputedReportMetrics;
}

export interface UploadRecord {
  id: string;
  fileName: string;
  fileSize: number;
  rowCount: number;
  uploadedAt: string;
}

export type AppRoute =
  | 'overview'
  | 'upload'
  | 'mapping'
  | 'configure'
  | 'analytics'
  | 'pdf'
  | 'history'
  | 'clients'
  | 'settings'
  | 'help';
