import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { AppRoute } from '../types/report';

interface ReportStepperProps {
  currentStep: 1 | 2 | 3 | 4;
  canAccessMapping: boolean;
  canAccessConfigure: boolean;
  canAccessAnalytics: boolean;
  onNavigate: (route: AppRoute) => void;
}

const STEPS: Array<{
  step: 1 | 2 | 3 | 4;
  label: string;
  route: AppRoute;
}> = [
  { step: 1, label: 'Upload Export', route: 'upload' },
  { step: 2, label: 'Preview & Mapping', route: 'mapping' },
  { step: 3, label: 'Configure & GST', route: 'configure' },
  { step: 4, label: 'Analytics & PDF', route: 'analytics' },
];

export const ReportStepper: React.FC<ReportStepperProps> = ({
  currentStep,
  canAccessMapping,
  canAccessConfigure,
  canAccessAnalytics,
  onNavigate,
}) => {
  const isStepClickable = (step: number) => {
    if (step === 1) return true;
    if (step === 2) return canAccessMapping;
    if (step === 3) return canAccessConfigure;
    if (step === 4) return canAccessAnalytics;
    return false;
  };

  return (
    <nav
      aria-label="Report creation steps"
      className="flex flex-wrap items-center gap-2 sm:gap-3 pb-4 border-b border-[#E5E7EB]"
    >
      {STEPS.map((item, idx) => {
        const isDone = item.step < currentStep;
        const isCurrent = item.step === currentStep;
        const clickable = isStepClickable(item.step);

        return (
          <React.Fragment key={item.step}>
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onNavigate(item.route)}
              className={`flex items-center gap-2 text-left transition-opacity ${
                clickable ? 'cursor-pointer hover:opacity-85' : 'cursor-not-allowed opacity-60'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-medium shrink-0 ${
                  isDone
                    ? 'bg-[#ECFDF5] text-[#005320]'
                    : isCurrent
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F3F4F6] text-[#6A707E]'
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : item.step}
              </span>
              <span
                className={`text-[12px] font-medium whitespace-nowrap ${
                  isCurrent ? 'text-[#111827]' : 'text-[#6A707E]'
                }`}
              >
                {item.label}
              </span>
            </button>
            {idx < STEPS.length - 1 && (
              <ChevronRight className="w-4 h-4 text-[#6A707E] shrink-0" />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
