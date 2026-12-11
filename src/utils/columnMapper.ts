import { CanonicalField, ColumnMapping, FieldDefinition } from '../types/report';

export const FIELD_DEFINITIONS: FieldDefinition[] = [
  {
    key: 'reportingDate',
    label: 'Reporting Date',
    required: true,
    category: 'core',
    description: 'Date of ad delivery (e.g., Reporting starts, Day, Date)',
  },
  {
    key: 'campaignName',
    label: 'Campaign Name',
    required: true,
    category: 'core',
    description: 'Meta Ads Campaign name',
  },
  {
    key: 'adSetName',
    label: 'Ad Set Name',
    required: false,
    category: 'core',
    description: 'Optional Ad Set breakdown name',
  },
  {
    key: 'adName',
    label: 'Ad Name',
    required: false,
    category: 'core',
    description: 'Optional Creative / Ad name',
  },
  {
    key: 'amountSpent',
    label: 'Amount Spent',
    required: true,
    category: 'core',
    description: 'Advertising cost / spend column',
  },
  {
    key: 'impressions',
    label: 'Impressions',
    required: false,
    category: 'delivery',
    description: 'Total ad impressions served',
  },
  {
    key: 'reach',
    label: 'Reach',
    required: false,
    category: 'delivery',
    description: 'Reported unique accounts reached per row',
  },
  {
    key: 'linkClicks',
    label: 'Link Clicks',
    required: false,
    category: 'delivery',
    description: 'Clicks on links to destinations',
  },
  {
    key: 'ctr',
    label: 'CTR',
    required: false,
    category: 'delivery',
    description: 'Click-through rate (recalculated from clicks/impressions when available)',
  },
  {
    key: 'cpc',
    label: 'CPC',
    required: false,
    category: 'delivery',
    description: 'Cost per link click',
  },
  {
    key: 'cpm',
    label: 'CPM',
    required: false,
    category: 'delivery',
    description: 'Cost per 1,000 impressions',
  },
  {
    key: 'results',
    label: 'Results',
    required: false,
    category: 'conversion',
    description: 'Primary Meta Ads Manager Results column',
  },
  {
    key: 'resultType',
    label: 'Result Type',
    required: false,
    category: 'conversion',
    description: 'Result indicator / objective type',
  },
  {
    key: 'costPerResult',
    label: 'Cost Per Result',
    required: false,
    category: 'conversion',
    description: 'Reported cost per result',
  },
  {
    key: 'websitePurchases',
    label: 'Website Purchases',
    required: false,
    category: 'conversion',
    description: 'Purchases / Website purchases count',
  },
  {
    key: 'leads',
    label: 'Leads',
    required: false,
    category: 'conversion',
    description: 'Meta Leads / Website leads / On-Facebook leads',
  },
  {
    key: 'appInstalls',
    label: 'App Installs',
    required: false,
    category: 'conversion',
    description: 'Mobile app installs count',
  },
  {
    key: 'purchaseConversionValue',
    label: 'Purchase Conversion Value',
    required: false,
    category: 'revenue',
    description: 'Attributed conversion revenue value',
  },
  {
    key: 'purchaseRoas',
    label: 'Purchase ROAS',
    required: false,
    category: 'revenue',
    description: 'Meta reported Purchase ROAS',
  },
];

const FIELD_ALIASES: Record<CanonicalField, string[]> = {
  reportingDate: [
    'reporting starts',
    'reporting start',
    'day',
    'date',
    'reporting date',
    'report date',
    'start date',
    'reporting ends',
    'date start',
    'time period',
  ],
  campaignName: [
    'campaign name',
    'campaign',
    'campaigns',
    'campaign title',
  ],
  adSetName: [
    'ad set name',
    'adset name',
    'ad set',
    'adset',
  ],
  adName: [
    'ad name',
    'ad',
    'creative name',
    'ad creative',
  ],
  amountSpent: [
    'amount spent',
    'spend',
    'cost',
    'ad spend',
    'total spent',
    'total spend',
    'media spend',
  ],
  impressions: [
    'impressions',
    'impr',
    'impression',
  ],
  reach: [
    'reach',
    'unique reach',
    'accounts center accounts reached',
  ],
  linkClicks: [
    'link clicks',
    'clicks (all)',
    'outbound clicks',
    'unique link clicks',
    'clicks',
  ],
  ctr: [
    'ctr (link click-through rate)',
    'ctr (all)',
    'link click-through rate',
    'ctr',
    'click-through rate',
  ],
  cpc: [
    'cpc (cost per link click)',
    'cpc (all)',
    'cost per link click',
    'cpc',
  ],
  cpm: [
    'cpm (cost per 1,000 impressions)',
    'cpm (cost per 1000 impressions)',
    'cost per 1,000 impressions',
    'cpm',
  ],
  results: [
    'results',
    'result',
    'conversions',
    'total results',
  ],
  resultType: [
    'result type',
    'result indicator',
    'conversion type',
    'objective',
  ],
  costPerResult: [
    'cost per result',
    'cost per results',
    'cpr',
    'cost per conversion',
  ],
  websitePurchases: [
    'website purchases',
    'purchases',
    'purchase',
    'meta pixel purchases',
    'omni purchases',
    'total purchases',
  ],
  leads: [
    'leads',
    'lead',
    'website leads',
    'on-facebook leads',
    'meta leads',
    'instant form leads',
    'total leads',
  ],
  appInstalls: [
    'app installs',
    'mobile app installs',
    'installs',
    'app install',
  ],
  purchaseConversionValue: [
    'purchase conversion value',
    'purchases conversion value',
    'website purchases conversion value',
    'website purchase conversion value',
    'conversion value',
    'conv. value',
    'revenue',
    'purchase value',
    'total conversion value',
  ],
  purchaseRoas: [
    'purchase roas (return on ad spend)',
    'website purchase roas (return on ad spend)',
    'purchase roas',
    'return on ad spend',
    'roas',
  ],
};

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .replace(/\([^)]*\)/g, (m) => ` ${m} `)
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripCurrencySuffix(header: string): string {
  return header
    .toLowerCase()
    .replace(/\((inr|usd|aed|gbp|eur|cad|aud|sgd)\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function autoDetectColumnMapping(headers: string[]): {
  mapping: ColumnMapping;
  autoMatched: CanonicalField[];
} {
  const mapping: ColumnMapping = {
    reportingDate: null,
    campaignName: null,
    adSetName: null,
    adName: null,
    amountSpent: null,
    impressions: null,
    reach: null,
    linkClicks: null,
    ctr: null,
    cpc: null,
    cpm: null,
    results: null,
    resultType: null,
    costPerResult: null,
    websitePurchases: null,
    leads: null,
    appInstalls: null,
    purchaseConversionValue: null,
    purchaseRoas: null,
  };

  const usedHeaders = new Set<string>();
  const autoMatched: CanonicalField[] = [];

  const normalizedHeaders = headers.map((h) => ({
    original: h,
    norm: normalizeHeader(h),
    stripped: stripCurrencySuffix(h),
  }));

  // Pass 1: exact match (after stripping currency suffix like "(INR)")
  for (const fieldDef of FIELD_DEFINITIONS) {
    const aliases = FIELD_ALIASES[fieldDef.key];
    for (const alias of aliases) {
      const match = normalizedHeaders.find(
        (h) =>
          !usedHeaders.has(h.original) &&
          (h.stripped === alias || h.norm === alias)
      );
      if (match) {
        mapping[fieldDef.key] = match.original;
        usedHeaders.add(match.original);
        autoMatched.push(fieldDef.key);
        break;
      }
    }
  }

  // Pass 2: prefix / substring match for remaining unmapped fields
  for (const fieldDef of FIELD_DEFINITIONS) {
    if (mapping[fieldDef.key]) continue;
    const aliases = FIELD_ALIASES[fieldDef.key];
    for (const alias of aliases) {
      if (alias.length < 4 && fieldDef.key !== 'ctr' && fieldDef.key !== 'cpc' && fieldDef.key !== 'cpm') {
        continue;
      }
      const match = normalizedHeaders.find((h) => {
        if (usedHeaders.has(h.original)) return false;
        // Avoid matching "cost per result" to "results"
        if (fieldDef.key === 'results' && h.stripped.includes('cost')) return false;
        if (fieldDef.key === 'leads' && h.stripped.includes('cost')) return false;
        if (fieldDef.key === 'websitePurchases' && (h.stripped.includes('value') || h.stripped.includes('roas') || h.stripped.includes('cost'))) return false;
        if (fieldDef.key === 'appInstalls' && h.stripped.includes('cost')) return false;
        if (fieldDef.key === 'linkClicks' && (h.stripped.includes('cost') || h.stripped.includes('rate') || h.stripped.includes('ctr') || h.stripped.includes('cpc'))) return false;
        if (fieldDef.key === 'impressions' && h.stripped.includes('cost')) return false;
        return h.stripped.startsWith(alias) || h.stripped.includes(alias);
      });
      if (match) {
        mapping[fieldDef.key] = match.original;
        usedHeaders.add(match.original);
        autoMatched.push(fieldDef.key);
        break;
      }
    }
  }

  return { mapping, autoMatched };
}

export function detectCurrencyFromHeaders(
  headers: string[],
  rows: Record<string, unknown>[]
): 'INR' | 'USD' | 'AED' | 'GBP' | 'EUR' | null {
  const joinedHeaders = headers.join(' ').toUpperCase();
  if (joinedHeaders.includes('(INR)') || joinedHeaders.includes('INR')) return 'INR';
  if (joinedHeaders.includes('(USD)') || joinedHeaders.includes('USD')) return 'USD';
  if (joinedHeaders.includes('(AED)') || joinedHeaders.includes('AED')) return 'AED';
  if (joinedHeaders.includes('(GBP)') || joinedHeaders.includes('GBP')) return 'GBP';
  if (joinedHeaders.includes('(EUR)') || joinedHeaders.includes('EUR')) return 'EUR';

  for (const row of rows.slice(0, 10)) {
    for (const val of Object.values(row)) {
      if (typeof val === 'string') {
        if (val.includes('₹')) return 'INR';
        if (val.includes('$')) return 'USD';
        if (val.includes('£')) return 'GBP';
        if (val.includes('€')) return 'EUR';
      }
    }
  }
  return null;
}
