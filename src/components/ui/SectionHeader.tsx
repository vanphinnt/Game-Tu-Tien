import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  description?: string;
  backLabel?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  backLabel,
  onBack,
  actions,
}) => {
  return (
    <div className="flex flex-col gap-3 border-b border-[#2e3b46]/80 pb-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {onBack && backLabel && (
          <button
            type="button"
            onClick={onBack}
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#9aa6b2] transition-colors hover:text-[#f2d99b] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Quay lại {backLabel}</span>
          </button>
        )}
        <h1 className="font-display text-xl font-bold tracking-tight text-[#f4ecdd] sm:text-2xl">
          {title}
        </h1>
        {description && (
          <p className="mt-0.5 text-xs text-[#9aa6b2] sm:text-sm">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
};
