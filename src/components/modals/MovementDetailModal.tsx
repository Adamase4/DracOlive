import React, { useEffect, useId, useState } from 'react';
import { ChevronDown, ChevronUp, Image, X } from 'lucide-react';
import { DEFAULT_EVENT_LABEL } from '../../constants/treasury';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Movement, MovementFilters, ThemeClasses } from '../../types/treasury';
import { formatDateShort, formatNegEUR, formatPosEUR } from '../../utils/formatters';
import { isValidReceiptSrc } from '../../utils/validation';
import { Modal } from '../ui/Modal';

interface MovementDetailModalProps {
  movement: Movement | null;
  darkMode: boolean;
  theme: ThemeClasses;
  positionLabel?: string;
  canPrev?: boolean;
  canNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onOpenInLedger: (preset: Partial<MovementFilters> & { query?: string }) => void;
  onEdit: (mov: Movement) => void;
  onMarkReturned: (mov: Movement) => void;
  onMarkPaid: (mov: Movement) => void;
  onPreviewReceipt: (mov: Movement) => void;
}

export const MovementDetailModal: React.FC<MovementDetailModalProps> = ({
  movement,
  darkMode,
  theme,
  positionLabel,
  canPrev = false,
  canNext = false,
  onPrev,
  onNext,
  onClose,
  onOpenInLedger,
  onEdit,
  onMarkReturned,
  onMarkPaid,
  onPreviewReceipt,
}) => {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const drawerTitleId = useId();

  useEffect(() => {
    if (!movement) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowUp' && canPrev && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowDown' && canNext && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [movement, canPrev, canNext, onPrev, onNext, onClose]);

  if (!movement) return null;
  const receiptLoadError = Boolean(movement.receiptImage && failedSrc === movement.receiptImage);

  const detailBody = (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {movement.pendingReturn ? (
          <span
            className={`px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-bold uppercase ${theme.amberText}`}
          >
            Pendent retornar a {movement.member}
          </span>
        ) : movement.status === 'pendent' ? (
          <span
            className={`px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-[10px] font-bold uppercase ${theme.roseText}`}
          >
            Factura pendent de pagar
          </span>
        ) : (
          <span
            className={`px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[10px] font-bold uppercase ${theme.emeraldText}`}
          >
            Liquidat
          </span>
        )}
        <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${theme.pill}`}>
          {movement.category}
        </span>
      </div>

      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${theme.subCard}`}>
        <div>
          <div className={`text-[11px] font-semibold ${theme.muted}`}>Import del moviment</div>
          <div className={`text-xs mt-0.5 ${theme.muted}`}>
            Data:{' '}
            <strong className={darkMode ? 'text-white' : 'text-[#121B14]'}>
              {formatDateShort(movement.date)}
            </strong>
          </div>
        </div>
        <div
          className={`font-display font-extrabold text-2xl num-tabular shrink-0 ${
            movement.type === 'ingres' ? theme.incomeText : theme.expenseText
          }`}
        >
          {movement.type === 'ingres' ? formatPosEUR(movement.amount) : formatNegEUR(movement.amount)}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Acte associat</div>
          <div className="font-semibold mt-0.5">{movement.act}</div>
        </div>
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Esdeveniment</div>
          <div className="font-semibold mt-0.5">{movement.esdeveniment || DEFAULT_EVENT_LABEL}</div>
        </div>
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Mètode de pagament</div>
          <div className="font-semibold mt-0.5">{movement.paymentMethod}</div>
        </div>
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Membre / Responsable</div>
          <div className="font-semibold mt-0.5">{movement.member || 'Tresoreria'}</div>
        </div>
      </div>

      {movement.notes && (
        <div className={`p-3 rounded-xl border text-xs ${theme.subCard}`}>
          <div className={`font-semibold mb-0.5 ${theme.muted}`}>Notes i observacions</div>
          <div className="leading-relaxed">{movement.notes}</div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className={`text-[11px] font-semibold ${theme.muted}`}>Justificant / Tiquet adjunt</div>
        {isValidReceiptSrc(movement.receiptImage) && !receiptLoadError ? (
          <img
            src={movement.receiptImage}
            alt={`Tiquet de ${movement.concept}`}
            onClick={() => onPreviewReceipt(movement)}
            onError={() => setFailedSrc(movement.receiptImage || null)}
            className="w-full max-h-56 object-contain rounded-2xl bg-black/80 border border-[#EAB308]/30 cursor-pointer"
          />
        ) : (
          <div className={`p-4 rounded-2xl border border-dashed flex items-center gap-3 text-xs ${theme.subCard}`}>
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.pill}`}>
              <Image className={`w-4 h-4 ${theme.muted}`} />
            </div>
            <div>
              <div className="font-semibold">Sense tiquet adjunt</div>
              <div className={`text-[11px] ${theme.muted}`}>
                {receiptLoadError
                  ? 'No s’ha pogut carregar el fitxer del tiquet, però les dades comptables estan verificades.'
                  : 'Pots adjuntar una foto del tiquet editant aquest moviment.'}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`flex flex-wrap items-center justify-end gap-2 pt-3 border-t ${theme.divider}`}>
        <button
          type="button"
          onClick={() => {
            const concept = movement.concept;
            onClose();
            onOpenInLedger({ query: concept });
          }}
          className={`px-3 py-2 rounded-xl text-xs cursor-pointer ${theme.secondaryBtn}`}
        >
          Veure al llibre
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onEdit(movement);
          }}
          className={`px-3 py-2 rounded-xl text-xs cursor-pointer ${theme.secondaryBtn}`}
        >
          Editar
        </button>
        {movement.pendingReturn && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onMarkReturned(movement);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${theme.warningBtn}`}
          >
            Marcar retornat
          </button>
        )}
        {!movement.pendingReturn && movement.status === 'pendent' && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onMarkPaid(movement);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${theme.whatsappBtn}`}
          >
            Marcar pagat
          </button>
        )}
      </div>
    </>
  );

  // En escriptori (>= md): Panel lateral lliscant (Slide-over Inspector estil Linear / Stripe)
  if (isDesktop) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end"
        onClick={onClose}
        role="presentation"
      >
        <aside
          role="dialog"
          aria-modal="true"
          aria-labelledby={drawerTitleId}
          onClick={(e) => e.stopPropagation()}
          className={`specular-top w-full max-w-md h-full border-l shadow-2xl flex flex-col animate-slide-over ${theme.card}`}
        >
          <div className={`px-5 py-4 border-b flex items-start justify-between gap-3 ${theme.divider}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-semibold ${theme.muted}`}>Inspector d’apunt</span>
                {positionLabel && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border num-tabular ${theme.subCard} ${theme.muted}`}>
                    {positionLabel}
                  </span>
                )}
              </div>
              <h3 id={drawerTitleId} className="font-display font-bold text-lg leading-snug mt-0.5">
                {movement.concept}
              </h3>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {(onPrev || onNext) && (
                <>
                  <button
                    type="button"
                    disabled={!canPrev}
                    onClick={onPrev}
                    aria-label="Apunt anterior (Fletxa amunt)"
                    title="Anterior (↑)"
                    className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 ${theme.pill}`}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!canNext}
                    onClick={onNext}
                    aria-label="Apunt següent (Fletxa avall)"
                    title="Següent (↓)"
                    className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 ${theme.pill}`}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Tancar inspector"
                className={`p-1.5 rounded-lg border cursor-pointer ml-1 ${theme.pill}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-4">{detailBody}</div>
        </aside>
      </div>
    );
  }

  // En mòbil (< md): Modal ergonòmic centrat
  return (
    <Modal open={Boolean(movement)} onClose={onClose} title={movement.concept} maxWidthClass="max-w-lg" theme={theme}>
      {detailBody}
    </Modal>
  );
};
