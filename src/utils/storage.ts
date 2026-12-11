import {
  AgencySettings,
  ClientProfile,
  SavedReport,
  UploadRecord,
} from '../types/report';

const KEYS = {
  SETTINGS: 'adreportly_agency_settings_v1',
  CLIENTS: 'adreportly_clients_v1',
  REPORTS: 'adreportly_saved_reports_v1',
  UPLOADS: 'adreportly_recent_uploads_v1',
};

export const DEFAULT_AGENCY_SETTINGS: AgencySettings = {
  agencyName: 'GrowthPulse Digital',
  userName: 'Aarav Mehta',
  userRole: 'Performance Lead',
  timeZone: 'Asia/Kolkata',
  footerText: 'Prepared by GrowthPulse Digital · Confidential Client Report',
  defaultGstApplicable: true,
  defaultGstRate: 18,
  defaultCurrency: 'INR',
  defaultGstDisplayMode: 'both',
  defaultGstCostBasis: 'exclusive',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle storage quota gracefully
  }
}

export function loadAgencySettings(): AgencySettings {
  return { ...DEFAULT_AGENCY_SETTINGS, ...safeRead<Partial<AgencySettings>>(KEYS.SETTINGS, {}) };
}

export function saveAgencySettings(settings: AgencySettings): void {
  safeWrite(KEYS.SETTINGS, settings);
}

export function loadClients(): ClientProfile[] {
  return safeRead<ClientProfile[]>(KEYS.CLIENTS, []);
}

export function saveClients(clients: ClientProfile[]): void {
  safeWrite(KEYS.CLIENTS, clients);
}

export function loadSavedReports(): SavedReport[] {
  return safeRead<SavedReport[]>(KEYS.REPORTS, []);
}

export function saveSavedReports(reports: SavedReport[]): void {
  safeWrite(KEYS.REPORTS, reports);
}

export function loadRecentUploads(): UploadRecord[] {
  return safeRead<UploadRecord[]>(KEYS.UPLOADS, []);
}

export function saveRecentUploads(uploads: UploadRecord[]): void {
  safeWrite(KEYS.UPLOADS, uploads.slice(0, 10));
}

export function clearAllStoredData(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export function getLocalStorageUsageSummary(): {
  clientCount: number;
  reportCount: number;
  uploadCount: number;
  approxKB: number;
} {
  let bytes = 0;
  Object.values(KEYS).forEach((k) => {
    const val = localStorage.getItem(k);
    if (val) bytes += val.length * 2;
  });
  return {
    clientCount: loadClients().length,
    reportCount: loadSavedReports().length,
    uploadCount: loadRecentUploads().length,
    approxKB: Math.round((bytes / 1024) * 10) / 10,
  };
}
