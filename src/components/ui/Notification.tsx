import React from 'react';
import { X } from 'lucide-react';

interface NotificationProps {
  message: string | null;
  onDismiss?: () => void;
}

export const Notification: React.FC<NotificationProps> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-[calc(4.25rem+env(safe-area-inset-top))] z-[80] flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-lg border border-[#d4a853]/55 bg-[#151c22]/95 px-4 py-2.5 text-xs font-medium text-[#f4ecdd] shadow-lg backdrop-blur-sm sm:text-sm"
    >
      <span className="leading-snug">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#9aa6b2] transition-colors hover:text-[#f4ecdd]"
          aria-label="Đóng thông báo"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
