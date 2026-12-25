import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Đang tải dữ liệu...' }) => (
  <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-center text-sm text-[#9aa6b2]">
    <Loader2 className="h-5 w-5 animate-spin text-[#4fd1b0]" />
    <span>{label}</span>
  </div>
);

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#3a4a57]/80 bg-[#12181d]/60 px-6 py-10 text-center">
    <Inbox className="h-6 w-6 text-[#7f8c98]" />
    <h3 className="text-sm font-semibold text-[#ede4d3]">{title}</h3>
    {description && <p className="max-w-md text-xs leading-relaxed text-[#9aa6b2]">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  action?: React.ReactNode;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Đã xảy ra lỗi',
  message,
  action,
}) => (
  <div
    role="alert"
    className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#c04848]/50 bg-[#2a1618]/50 px-6 py-8 text-center"
  >
    <AlertCircle className="h-6 w-6 text-[#df6464]" />
    <h3 className="text-sm font-semibold text-[#f4ecdd]">{title}</h3>
    <p className="max-w-md text-xs leading-relaxed text-[#e6b3b3]">{message}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>
);
