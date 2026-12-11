import React from 'react';
import { ArrowRight, CheckCircle2, Download, Shield } from 'lucide-react';
import { AppRoute } from '../types/report';
import { generateSampleMetaAdsWorkbookBlob } from '../utils/excelParser';

interface HelpPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const HelpPage: React.FC<HelpPageProps> = ({ onNavigate }) => {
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
    <div className="max-w-[920px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold text-[#111827]">
            Meta Ads Reporting Guide
          </h1>
          <p className="text-[14px] text-[#6A707E]">
            How AdReportly parses Meta Ads exports, calculates GST & ROAS, and protects client data.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSample}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB] text-[14px] font-medium shrink-0"
        >
          <Download className="w-4 h-4 text-[#2563EB]" />
          <span>Download Sample Export</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-3">
          <h2 className="text-[16px] font-semibold text-[#111827]">
            1. Exporting from Meta Ads Manager
          </h2>
          <ul className="flex flex-col gap-2 text-[13px] text-[#4B5563]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>Open Meta Ads Manager and set Breakdown by Time → Day so each row has a Reporting Date.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>Export as Excel (.xlsx, .xls) or CSV (.csv) — no manual CSV conversion required.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>Include Amount Spent, Campaign Name, Impressions, Link Clicks, Results, and Purchase Conversion Value.</span>
            </li>
          </ul>
        </section>

        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-3">
          <h2 className="text-[16px] font-semibold text-[#111827]">
            2. Analytics & GST Accuracy Rules
          </h2>
          <ul className="flex flex-col gap-2 text-[13px] text-[#4B5563]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>Overall CPA and ROAS are always calculated from aggregate totals (never by averaging campaign ratios).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>ROAS uses pre-GST base ad spend by default. Conversion value is never altered by GST.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>If a selected date (default: Yesterday in Asia/Kolkata) is absent from your file, you are alerted clearly.</span>
            </li>
          </ul>
        </section>
      </div>

      <section className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-[15px] font-semibold text-[#003EA8]">
              100% Client-Side Browser Processing
            </h2>
            <p className="text-[13px] text-[#003EA8]/80">
              Spreadsheets are parsed in memory with SheetJS and rendered into A4 PDFs locally.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-[14px] font-medium shrink-0"
        >
          <span>Create New Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
};
