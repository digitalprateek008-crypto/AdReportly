import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import { ReportStepper } from '../components/ReportStepper';
import { AppRoute, ParsedWorkbook } from '../types/report';
import { formatFileSize } from '../utils/formatters';
import {
  FileParseError,
  generateSampleMetaAdsWorkbookBlob,
  parseMetaAdsFile,
} from '../utils/excelParser';

interface UploadPageProps {
  workbook: ParsedWorkbook | null;
  onWorkbookLoaded: (wb: ParsedWorkbook) => void;
  onClearWorkbook: () => void;
  onNavigate: (route: AppRoute) => void;
  canAccessConfigure: boolean;
  canAccessAnalytics: boolean;
}

export const UploadPage: React.FC<UploadPageProps> = ({
  workbook,
  onWorkbookLoaded,
  onClearWorkbook,
  onNavigate,
  canAccessConfigure,
  canAccessAnalytics,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setIsProcessing(true);
    setProgress(25);

    try {
      setProgress(60);
      const parsed = await parseMetaAdsFile(file);
      setProgress(100);
      onWorkbookLoaded(parsed);
    } catch (err) {
      if (err instanceof FileParseError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          'An unexpected error occurred while reading the file. Please ensure it is a valid Meta Ads Excel or CSV export.'
        );
      }
      setProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleLoadSampleFile = async () => {
    const { blob, fileName } = generateSampleMetaAdsWorkbookBlob();
    const sampleFile = new File([blob], fileName, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await processFile(sampleFile);
  };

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

  const activeSheet = workbook ? workbook.sheets[workbook.selectedSheet] : null;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-8">
      <ReportStepper
        currentStep={1}
        canAccessMapping={Boolean(workbook)}
        canAccessConfigure={canAccessConfigure}
        canAccessAnalytics={canAccessAnalytics}
        onNavigate={onNavigate}
      />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] lg:text-[36px] leading-[34px] lg:leading-[44px] font-bold tracking-[-0.5px] text-[#111827]">
            Create Your Performance Report
          </h1>
          <p className="text-[16px] text-[#6A707E]">
            Upload your Meta Ads Manager export directly in the browser. Zero data leaves your device.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#111827] hover:bg-[#F9FAFB] text-[13px] font-medium whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#2563EB]" />
            <span>Download Sample .xlsx</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSampleFile}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] text-[#003EA8] hover:bg-[#DBEAFE] text-[13px] font-medium whitespace-nowrap"
          >
            <span>Try Sample Export</span>
          </button>
        </div>
      </header>

      {/* Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-start gap-3 text-[#93000B]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#BF0715]" />
          <div className="flex flex-col gap-0.5">
            <span className="text-[14px] font-semibold">Unable to process file</span>
            <span className="text-[13px]">{errorMsg}</span>
          </div>
        </div>
      )}

      {/* Drag and Drop Upload Zone */}
      <section className="flex flex-col gap-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-4 transition-colors ${
            isDragging
              ? 'border-[#2563EB] bg-[#EFF6FF]/60'
              : 'border-[#D1D5DB] hover:border-[#2563EB] bg-[#F9FAFB]/70'
          }`}
        >
          <div className="w-14 h-14 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
            <CloudUpload className="w-7 h-7" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Drag and drop your Meta Ads export here
            </h2>
            <p className="text-[14px] text-[#6A707E]">
              Supports Excel (.xlsx), legacy Excel (.xls), and CSV files up to 25 MB.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors text-[14px] font-medium"
            >
              <FolderOpen className="w-4 h-4" />
              <span>{workbook ? 'Replace File' : 'Browse Files'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[12px] font-mono text-[#6A707E]">
            <span className="bg-white border border-[#E5E7EB] px-2.5 py-1 rounded">.xlsx</span>
            <span className="bg-white border border-[#E5E7EB] px-2.5 py-1 rounded">.xls</span>
            <span className="bg-white border border-[#E5E7EB] px-2.5 py-1 rounded">.csv</span>
          </div>
        </div>

        {/* Processing / Uploaded File Card */}
        {(isProcessing || (workbook && activeSheet)) && (
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-md bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-[13px] font-medium text-[#111827] truncate">
                    {isProcessing ? 'Reading spreadsheet...' : workbook?.fileName}
                  </span>
                  {workbook && activeSheet && !isProcessing && (
                    <span className="text-[12px] text-[#6A707E] tabular-nums">
                      {formatFileSize(workbook.fileSize)} · {activeSheet.rows.length} rows detected
                      {workbook.sheetNames.length > 1
                        ? ` · ${workbook.sheetNames.length} worksheets`
                        : ''}
                      {activeSheet.blankRowsSkipped > 0
                        ? ` · ${activeSheet.blankRowsSkipped} blank rows skipped`
                        : ''}
                    </span>
                  )}
                </div>
              </div>
              {!isProcessing && workbook && (
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#005320]">
                    <CheckCircle2 className="w-4 h-4 text-[#006E2D]" />
                    <span>Ready for mapping</span>
                  </span>
                  <button
                    type="button"
                    onClick={onClearWorkbook}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E5E7EB] text-[#4B5563] hover:bg-[#FEF2F2] hover:text-[#93000B] hover:border-[#FECACA] transition-colors text-[12px] font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>

            <div
              className="w-full h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={isProcessing ? progress : 100}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[#2563EB] rounded-full transition-all duration-200"
                style={{ width: `${isProcessing ? progress : 100}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* File Preview or Supported Columns Reference */}
      {workbook && activeSheet ? (
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[#111827]">
                Raw File Preview (First 5 Rows)
              </h2>
              <p className="text-[13px] text-[#6A707E]">
                Worksheet: <span className="font-mono text-[#111827]">{activeSheet.name}</span> ·{' '}
                {activeSheet.headers.length} columns detected
              </p>
            </div>
          </div>
          <div className="w-full overflow-x-auto border border-[#E5E7EB] rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                <tr>
                  {activeSheet.headers.slice(0, 8).map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E] whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {activeSheet.rows.slice(0, 5).map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F9FAFB]">
                    {activeSheet.headers.slice(0, 8).map((h) => (
                      <td
                        key={h}
                        className="py-2.5 px-3 text-[12px] text-[#111827] whitespace-nowrap max-w-[220px] truncate"
                      >
                        {String(row[h] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[15px] font-semibold text-[#111827]">
              Supported Meta Ads Manager Export Columns
            </h2>
            <p className="text-[12px] text-[#6A707E]">
              Standard Ads Manager exports are detected automatically regardless of column position or currency suffix.
            </p>
          </div>
          <div className="w-full overflow-x-auto bg-white border border-[#E5E7EB] rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E]">
                    Reporting Starts
                  </th>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E]">
                    Campaign Name
                  </th>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E]">
                    Ad Set Name
                  </th>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E] text-right">
                    Amount Spent (INR)
                  </th>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E] text-right">
                    Impressions
                  </th>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E] text-right">
                    Results
                  </th>
                  <th className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E] text-right">
                    Purchase Value
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="py-2.5 px-3 font-mono text-[12px] text-[#6A707E]">YYYY-MM-DD</td>
                  <td className="py-2.5 px-3 text-[12px] text-[#4B5563]">Campaign title</td>
                  <td className="py-2.5 px-3 text-[12px] text-[#4B5563]">Optional breakdown</td>
                  <td className="py-2.5 px-3 text-[12px] text-[#4B5563] text-right">Numeric / Currency</td>
                  <td className="py-2.5 px-3 text-[12px] text-[#4B5563] text-right">Integer</td>
                  <td className="py-2.5 px-3 text-[12px] text-[#4B5563] text-right">Conversions</td>
                  <td className="py-2.5 px-3 text-[12px] text-[#4B5563] text-right">Optional revenue</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Footer Navigation */}
      <footer className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[14px] font-medium"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!workbook}
          onClick={() => onNavigate('mapping')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-[14px] font-medium"
        >
          <span>Continue to Column Mapping</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
