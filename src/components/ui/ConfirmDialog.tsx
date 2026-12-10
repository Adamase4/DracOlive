import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { ConfirmDialogState, ThemeClasses } from '../../types/treasury';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  dialog: ConfirmDialogState | null;
  onCancel: () => void;
  theme: ThemeClasses;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ dialog, onCancel, theme }) => {
  if (!dialog) return null;
  const isDanger = dialog.tone !== 'warning';

  const handleConfirm = async () => {
    const fn = dialog.onConfirm;
    onCancel();
    await fn();
  };

  return (
    <Modal
      open={Boolean(dialog)}
      onClose={onCancel}
      title={dialog.title}
      maxWidthClass="max-w-md"
      theme={theme}
      headerIcon={
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
            isDanger ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/15 text-amber-400'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
      }
    >
      <p className={`text-xs sm:text-sm leading-relaxed ${theme.muted}`}>{dialog.message}</p>
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${theme.pill}`}
        >
          Cancel·lar
        </button>
        <button
          type="button"
          onClick={() => void handleConfirm()}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
            isDanger
              ? 'bg-rose-500 hover:bg-rose-400 text-white'
              : 'bg-yellow-400 hover:bg-yellow-300 text-[#14200f]'
          }`}
        >
          {dialog.confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
