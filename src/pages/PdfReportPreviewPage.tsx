import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FilePlus2,
  Loader2,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { PdfReportDocument } from '../components/PdfReportDocument';
import { AppRoute, ComputedReportMetrics, ReportConfig } from '../types/report';
import { exportA4PagesToPdf } from '../utils/pdfExporter';

interface PdfReportPreviewPageProps {
  config: ReportConfig;
  metrics: ComputedReportMetrics;
  onNavigate: (route: AppRoute) => void;
  isFromWorkflow: boolean;
}

export const PdfReportPreviewPage: React.FC<PdfReportPreviewPageProps> = ({
  config,
  metrics,
  onNavigate,
  isFromWorkflow,
}) => {
  const pageRefs = useRef<Array<HTMLElement | null>>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    setExportError(null);
    setIsExporting(true);
    try {
      const elements = pageRefs.current.filter((el): el is HTMLElement => el !== null);
      const clientSlug = (config.businessName || config.clientName || 'Client')
        .trim()
        .replace(/\s+/g, '_');
      const dateSlug =
        metrics.filteredDates.length > 0
          ? metrics.filteredDates[metrics.filteredDates.length - 1]
          : new Date().toISOString().slice(0, 10);

      await exportA4PagesToPdf(
        elements,
        `AdReportly_${clientSlug}_${dateSlug}.pdf`,
        (curr, total) => setExportProgress(`Rendering page ${curr} of ${total}...`)
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Failed to generate PDF. Try using the Print button to save as PDF.'
      );
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      {/* Sticky PDF Action Bar */}
      <div className="no-print bg-white border-b border-[#E5E7EB] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-1.5 text-[#4B5563] hover:text-[#111827] text-[13px] font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Analytics</span>
          </button>
          <span className="text-[#D1D5DB]">/</span>
          <h1 className="text-[15px] font-semibold text-[#111827]">
            PDF Report Preview (A4 Portrait)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isFromWorkflow && (
            <button
              type="button"
              onClick={() => onNavigate('configure')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB] text-[12px] font-medium"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Edit Settings</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB] text-[12px] font-medium"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Report</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB] text-[12px] font-medium"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors text-[12px] font-medium"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{exportProgress || 'Generating PDF...'}</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {exportError && (
        <div className="no-print max-w-[820px] mx-auto px-4 pt-4">
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3 text-[13px] text-[#93000B]">
            {exportError}
          </div>
        </div>
      )}

      {/* A4 Pages Container */}
      <div className="max-w-[820px] mx-auto px-4 py-8">
        <PdfReportDocument config={config} metrics={metrics} pageRefs={pageRefs} />
      </div>
    </div>
  );
};
