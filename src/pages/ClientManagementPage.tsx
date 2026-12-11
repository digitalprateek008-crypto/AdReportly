import React, { useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AgencySettings,
  ClientProfile,
  ConversionMetricChoice,
  CurrencyCode,
  GstCostBasis,
  GstDisplayMode,
  SavedReport,
} from '../types/report';
import { CURRENCY_META } from '../utils/formatters';

interface ClientManagementPageProps {
  clients: ClientProfile[];
  reports: SavedReport[];
  settings: AgencySettings;
  onSaveClient: (client: ClientProfile) => void;
  onDeleteClient: (id: string) => void;
}

function createBlankDraft(settings: AgencySettings): Omit<ClientProfile, 'id' | 'updatedAt'> {
  return {
    clientName: '',
    businessName: '',
    industry: '',
    gstApplicable: settings.defaultGstApplicable,
    gstRate: settings.defaultGstRate,
    gstDisplayMode: settings.defaultGstDisplayMode,
    gstCostBasis: settings.defaultGstCostBasis,
    showGstInPdf: true,
    currency: settings.defaultCurrency,
    defaultConversionMetric: 'leads',
    brandingMode: 'co-branded',
    logoDataUrl: undefined,
  };
}

export const ClientManagementPage: React.FC<ClientManagementPageProps> = ({
  clients,
  reports,
  settings,
  onSaveClient,
  onDeleteClient,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(() => createBlankDraft(settings));
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const startNewClient = () => {
    setEditingId(null);
    setDraft(createBlankDraft(settings));
    setFormError(null);
    setSavedNotice(null);
  };

  const startEditClient = (client: ClientProfile) => {
    setEditingId(client.id);
    setDraft({
      clientName: client.clientName,
      businessName: client.businessName,
      industry: client.industry,
      gstApplicable: client.gstApplicable,
      gstRate: client.gstRate,
      gstDisplayMode: client.gstDisplayMode,
      gstCostBasis: client.gstCostBasis,
      showGstInPdf: client.showGstInPdf,
      currency: client.currency,
      defaultConversionMetric: client.defaultConversionMetric,
      brandingMode: client.brandingMode,
      logoDataUrl: client.logoDataUrl,
    });
    setFormError(null);
    setSavedNotice(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!draft.businessName.trim()) {
      setFormError('Business Name is required.');
      return;
    }
    if (!draft.clientName.trim()) {
      setFormError('Client Contact Name is required.');
      return;
    }

    const client: ClientProfile = {
      id: editingId || `client_${Date.now()}`,
      ...draft,
      clientName: draft.clientName.trim(),
      businessName: draft.businessName.trim(),
      industry: draft.industry.trim(),
      updatedAt: new Date().toISOString(),
    };

    onSaveClient(client);
    setSavedNotice(`Saved preferences for ${client.businessName}.`);
    if (!editingId) {
      setDraft(createBlankDraft(settings));
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getReportCount = (client: ClientProfile) => {
    return reports.filter(
      (r) =>
        r.config.clientId === client.id ||
        r.config.businessName.toLowerCase() === client.businessName.toLowerCase()
    ).length;
  };

  return (
    <div className="max-w-[1184px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold text-[#111827]">Clients</h1>
          <p className="text-[14px] text-[#6A707E]">
            Save client GST rules, currency, logos, and default conversion metrics so you don&apos;t reconfigure them on every report.
          </p>
        </div>
        <button
          type="button"
          onClick={startNewClient}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Client</span>
        </button>
      </header>

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Saved Clients List */}
        <section className="lg:col-span-2">
          {clients.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {clients.map((c) => {
                const isEditing = editingId === c.id;
                const count = getReportCount(c);
                return (
                  <article
                    key={c.id}
                    className={`bg-white rounded-xl p-5 flex flex-col justify-between gap-4 border ${
                      isEditing ? 'border-[#2563EB]' : 'border-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {c.logoDataUrl && (
                            <img
                              src={c.logoDataUrl}
                              alt={`${c.businessName} logo`}
                              className="w-8 h-8 object-contain rounded border border-[#E5E7EB] shrink-0"
                            />
                          )}
                          <h2 className="text-[15px] font-semibold text-[#111827] truncate">
                            {c.businessName}
                          </h2>
                        </div>
                        <span className="text-[12px] font-medium text-[#003EA8] shrink-0 tabular-nums">
                          {c.gstApplicable ? `GST ${c.gstRate}%` : 'No GST'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6A707E]">
                        {c.clientName}
                        {c.industry ? ` · ${c.industry}` : ''}
                      </p>
                      <dl className="grid grid-cols-2 gap-2 pt-2 text-[12px]">
                        <div>
                          <dt className="text-[#6A707E]">Currency</dt>
                          <dd className="font-medium text-[#111827]">{c.currency}</dd>
                        </div>
                        <div>
                          <dt className="text-[#6A707E]">Default Metric</dt>
                          <dd className="font-medium text-[#111827] capitalize">
                            {c.defaultConversionMetric === 'websitePurchases'
                              ? 'Purchases'
                              : c.defaultConversionMetric === 'appInstalls'
                                ? 'App Installs'
                                : c.defaultConversionMetric}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <footer className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                      <span className="text-[12px] text-[#6A707E] tabular-nums">
                        {count} report{count === 1 ? '' : 's'}
                      </span>
                      {confirmDeleteId === c.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteClient(c.id);
                              if (editingId === c.id) startNewClient();
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded bg-[#BF0715] text-white text-[12px] font-medium"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded border border-[#E5E7EB] text-[12px] text-[#4B5563]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditClient(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E5E7EB] text-[#111827] hover:bg-[#F9FAFB] text-[12px] font-medium"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${c.businessName}`}
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#E5E7EB] text-[#6A707E] hover:text-[#BF0715] hover:border-[#FECACA]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-10 text-center flex flex-col items-center gap-2">
              <Users className="w-8 h-8 text-[#9CA3AF]" />
              <h2 className="text-[16px] font-semibold text-[#111827]">
                No clients saved yet
              </h2>
              <p className="text-[13px] text-[#6A707E] max-w-md">
                Add your clients on the right to save their GST rates, currency, default conversion metric, and logos locally.
              </p>
            </div>
          )}
        </section>

        {/* Right Column: Client Preferences Form */}
        <aside className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
            <h2 className="text-[18px] font-semibold text-[#111827]">
              {editingId ? 'Edit Client Preferences' : 'Add Client Profile'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={startNewClient}
                className="text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8]"
              >
                + New
              </button>
            )}
          </div>

          {formError && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3 text-[12px] text-[#93000B]">
              {formError}
            </div>
          )}
          {savedNotice && (
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-md p-3 flex items-center gap-2 text-[12px] text-[#005320]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Business Name <span className="text-[#BF0715]">*</span>
              </span>
              <input
                type="text"
                required
                placeholder="e.g., Apex Dental Studio"
                value={draft.businessName}
                onChange={(e) => setDraft({ ...draft, businessName: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Client Contact Name <span className="text-[#BF0715]">*</span>
              </span>
              <input
                type="text"
                required
                placeholder="e.g., Dr. Rohan Kapoor"
                value={draft.clientName}
                onChange={(e) => setDraft({ ...draft, clientName: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">
                Industry / Category (Optional)
              </span>
              <input
                type="text"
                placeholder="e.g., Healthcare, D2C Beauty"
                value={draft.industry}
                onChange={(e) => setDraft({ ...draft, industry: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">GST Applicable</span>
                <select
                  value={draft.gstApplicable ? 'yes' : 'no'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gstApplicable: e.target.value === 'yes',
                    })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
                >
                  <option value="yes">Yes (Applicable)</option>
                  <option value="no">No GST</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">GST Rate (%)</span>
                <input
                  type="number"
                  disabled={!draft.gstApplicable}
                  min={0}
                  max={50}
                  step={0.5}
                  value={draft.gstRate}
                  onChange={(e) =>
                    setDraft({ ...draft, gstRate: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[14px] text-[#111827] tabular-nums disabled:opacity-50"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">GST Display</span>
                <select
                  disabled={!draft.gstApplicable}
                  value={draft.gstDisplayMode}
                  onChange={(e) =>
                    setDraft({ ...draft, gstDisplayMode: e.target.value as GstDisplayMode })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[13px] text-[#111827] disabled:opacity-50"
                >
                  <option value="both">Show Both</option>
                  <option value="including">Incl. GST</option>
                  <option value="excluding">Excl. GST</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">Spend Basis</span>
                <select
                  disabled={!draft.gstApplicable}
                  value={draft.gstCostBasis}
                  onChange={(e) =>
                    setDraft({ ...draft, gstCostBasis: e.target.value as GstCostBasis })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[13px] text-[#111827] disabled:opacity-50"
                >
                  <option value="exclusive">Exclusive</option>
                  <option value="inclusive">Inclusive</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">Default Currency</span>
                <select
                  value={draft.currency}
                  onChange={(e) =>
                    setDraft({ ...draft, currency: e.target.value as CurrencyCode })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
                >
                  {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                    <option key={c} value={c}>
                      {c} ({CURRENCY_META[c].symbol.trim()})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#111827]">Default Metric</span>
                <select
                  value={draft.defaultConversionMetric}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      defaultConversionMetric: e.target.value as ConversionMetricChoice,
                    })
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
                >
                  <option value="results">Results</option>
                  <option value="leads">Leads</option>
                  <option value="websitePurchases">Purchases</option>
                  <option value="appInstalls">App Installs</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Report Branding</span>
              <select
                value={draft.brandingMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    brandingMode: e.target.value as 'co-branded' | 'white-label',
                  })
                }
                className="w-full px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
              >
                <option value="co-branded">Agency Co-branded (Agency + Client)</option>
                <option value="white-label">White-label (Client Only)</option>
              </select>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#111827]">Client Logo (Optional)</span>
              <div className="flex items-center gap-3 p-2.5 rounded-md border border-dashed border-[#D1D5DB] bg-[#F9FAFB]">
                {draft.logoDataUrl ? (
                  <img
                    src={draft.logoDataUrl}
                    alt="Client logo"
                    className="w-8 h-8 object-contain rounded bg-white border border-[#E5E7EB]"
                  />
                ) : (
                  <Upload className="w-4 h-4 text-[#9CA3AF]" />
                )}
                <label className="cursor-pointer text-[12px] font-medium text-[#2563EB]">
                  <span>{draft.logoDataUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {draft.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, logoDataUrl: undefined })}
                    className="ml-auto text-[11px] text-[#6A707E] hover:text-[#BF0715]"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium"
            >
              <span>{editingId ? 'Update Client Profile' : 'Save Client Profile'}</span>
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
};
