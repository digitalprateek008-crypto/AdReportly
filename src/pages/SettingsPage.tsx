import React, { useState } from 'react';
import { CheckCircle2, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import {
  AgencySettings,
  CurrencyCode,
  GstCostBasis,
  GstDisplayMode,
} from '../types/report';
import { CURRENCY_META } from '../utils/formatters';
import { getLocalStorageUsageSummary } from '../utils/storage';

interface SettingsPageProps {
  settings: AgencySettings;
  onSaveSettings: (next: AgencySettings) => void;
  onClearAllData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onSaveSettings,
  onClearAllData,
}) => {
  const [draft, setDraft] = useState<AgencySettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const storageUsage = getLocalStorageUsageSummary();

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    onSaveSettings(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, agencyLogoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold text-[#111827]">Settings</h1>
          <p className="text-[14px] text-[#6A707E]">
            Manage agency branding, default GST rules, timezone, PDF footers, and local data privacy.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleSave()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>Save Changes</span>
        </button>
      </header>

      {savedNotice && (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5 flex items-center gap-2 text-[13px] text-[#005320]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Agency preferences and GST defaults saved locally.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Agency Branding */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-5">
          <h2 className="text-[18px] font-semibold text-[#111827] pb-3 border-b border-[#E5E7EB]">
            Agency Branding & PDF Defaults
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Agency Name</span>
              <input
                type="text"
                value={draft.agencyName}
                onChange={(e) => setDraft({ ...draft, agencyName: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Report Prepared By</span>
              <input
                type="text"
                value={draft.userName}
                onChange={(e) => setDraft({ ...draft, userName: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Default Reporting Time Zone
              </span>
              <select
                value={draft.timeZone}
                onChange={(e) => setDraft({ ...draft, timeZone: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+05:30)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST, UTC+04:00)</option>
                <option value="Europe/London">Europe/London (GMT, UTC+00:00)</option>
                <option value="America/New_York">America/New_York (EST, UTC-05:00)</option>
              </select>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Agency Logo</span>
              <div className="flex items-center gap-3 p-2.5 rounded-md border border-dashed border-[#D1D5DB] bg-[#F9FAFB]">
                {draft.agencyLogoDataUrl ? (
                  <img
                    src={draft.agencyLogoDataUrl}
                    alt="Agency logo"
                    className="w-9 h-9 object-contain rounded bg-white border border-[#E5E7EB]"
                  />
                ) : (
                  <div className="w-9 h-9 rounded bg-[#2563EB] text-white flex items-center justify-center text-[12px] font-semibold">
                    {draft.agencyName.slice(0, 2).toUpperCase() || 'AR'}
                  </div>
                )}
                <label className="cursor-pointer inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2563EB]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{draft.agencyLogoDataUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {draft.agencyLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, agencyLogoDataUrl: undefined })}
                    className="ml-auto text-[11px] text-[#6A707E] hover:text-[#BF0715]"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Default PDF Report Footer Text
              </span>
              <input
                type="text"
                value={draft.footerText}
                onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </label>
          </div>
        </section>

        {/* Default GST & Currency */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-5">
          <h2 className="text-[18px] font-semibold text-[#111827] pb-3 border-b border-[#E5E7EB]">
            Default GST & Currency Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Default GST Applicable
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, defaultGstApplicable: true })}
                  className={`py-1.5 px-3 rounded text-[12px] font-medium ${
                    draft.defaultGstApplicable
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#6A707E] hover:text-[#111827]'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, defaultGstApplicable: false })}
                  className={`py-1.5 px-3 rounded text-[12px] font-medium ${
                    !draft.defaultGstApplicable
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#6A707E] hover:text-[#111827]'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Default GST Rate (%)</span>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={draft.defaultGstRate}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      defaultGstRate: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 pr-8 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] tabular-nums focus:border-[#2563EB] focus:outline-none"
                />
                <span className="absolute right-3 text-[14px] text-[#6A707E]">%</span>
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Default Currency</span>
              <select
                value={draft.defaultCurrency}
                onChange={(e) =>
                  setDraft({ ...draft, defaultCurrency: e.target.value as CurrencyCode })
                }
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>
                    {CURRENCY_META[c].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Default Spend Display in PDF
              </span>
              <select
                value={draft.defaultGstDisplayMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    defaultGstDisplayMode: e.target.value as GstDisplayMode,
                  })
                }
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="both">Show Both (Before & Including GST)</option>
                <option value="excluding">Excluding GST Only</option>
                <option value="including">Including GST Only</option>
              </select>
            </label>

            <label className="sm:col-span-2 flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Default Uploaded Spend Cost Basis
              </span>
              <select
                value={draft.defaultGstCostBasis}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    defaultGstCostBasis: e.target.value as GstCostBasis,
                  })
                }
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="exclusive">Exclusive of GST (Standard Meta Ads Export)</option>
                <option value="inclusive">Inclusive of GST</option>
              </select>
            </label>
          </div>
        </section>
      </form>

      {/* Data Privacy & Local Storage Management */}
      <section className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1">
            <h2 className="text-[16px] font-semibold text-[#111827]">
              Data Privacy & Local Storage
            </h2>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              AdReportly processes all Excel and CSV exports strictly inside your browser. No raw client advertising data is uploaded to any external server. Only your agency defaults, saved client profiles, and generated report summaries are stored in browser localStorage.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#E5E7EB]">
          <div className="text-[12px] text-[#6A707E] tabular-nums">
            Stored locally: <strong className="text-[#111827]">{storageUsage.reportCount}</strong> reports ·{' '}
            <strong className="text-[#111827]">{storageUsage.clientCount}</strong> clients ·{' '}
            <strong className="text-[#111827]">{storageUsage.approxKB} KB</strong>
          </div>

          {confirmWipe ? (
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-medium text-[#93000B]">
                Delete all saved reports, clients & settings?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmWipe(false);
                }}
                className="px-3 py-1.5 rounded-md bg-[#BF0715] text-white text-[12px] font-medium"
              >
                Yes, Delete All Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white text-[#4B5563] text-[12px] font-medium"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#FECACA] bg-white text-[#93000B] hover:bg-[#FEF2F2] text-[12px] font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All Stored Data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
