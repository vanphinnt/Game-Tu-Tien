import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  subtitle,
  onClose,
  footer,
  maxWidthClass = 'max-w-xl',
  children,
}) => {
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 pt-[env(safe-area-inset-top)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`surface-panel animate-modal-in flex max-h-[90dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-2xl sm:rounded-xl`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#2e3b46]/80 bg-[#12181d] px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-bold text-[#f2d99b] sm:text-xl">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#9aa6b2]">{subtitle}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] text-[#c3cdd6] transition-colors hover:border-[#d4a853] hover:text-[#f4ecdd]"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">{children}</div>

        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#2e3b46]/80 bg-[#12181d] px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
