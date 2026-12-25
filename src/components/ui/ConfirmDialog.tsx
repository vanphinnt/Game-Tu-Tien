import React from 'react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center rounded-lg border border-[#3a4a57] px-4 text-xs font-medium text-[#c3cdd6] transition-colors hover:border-[#a87f31] hover:text-[#f4ecdd] whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              danger
                ? 'bg-[#c04848] text-[#f4ecdd] hover:bg-[#df6464]'
                : 'bg-[#d4a853] text-[#0c0f12] hover:bg-[#e8c474]'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[#c3cdd6]">{description}</p>
    </Modal>
  );
};
