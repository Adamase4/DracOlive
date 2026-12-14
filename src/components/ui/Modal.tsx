import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { ThemeClasses } from '../../types/treasury';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerIcon?: React.ReactNode;
  maxWidthClass?: string;
  alignTop?: boolean;
  hideHeader?: boolean;
  theme: ThemeClasses;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerIcon,
  maxWidthClass = 'max-w-lg',
  alignTop = false,
  hideHeader = false,
  theme,
  children,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-center p-3 sm:p-4 overflow-y-auto ${
        alignTop ? 'items-start pt-12 sm:pt-20' : 'items-center'
      }`}
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title && !hideHeader ? titleId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`specular-top w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto custom-scroll rounded-3xl border shadow-2xl my-auto animate-view-enter ${
          hideHeader ? '' : 'p-5 sm:p-6 space-y-4'
        } ${theme.card}`}
      >
        {!hideHeader && (
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {headerIcon && <div className="shrink-0 mt-0.5">{headerIcon}</div>}
              <div className="min-w-0">
                {title && (
                  <h3 id={titleId} className="font-display font-black text-base sm:text-lg leading-snug">
                    {title}
                  </h3>
                )}
                {subtitle && <p className={`text-xs mt-0.5 ${theme.muted}`}>{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tancar diàleg"
              className={`p-1.5 rounded-xl border cursor-pointer shrink-0 transition hover:border-yellow-400/60 ${theme.pill}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
