import React, { useState } from 'react';
import { Image } from 'lucide-react';
import { DEFAULT_EVENT_LABEL } from '../../constants/treasury';
import type { Movement, MovementFilters, ThemeClasses } from '../../types/treasury';
import { formatDateShort, formatNegEUR, formatPosEUR } from '../../utils/formatters';
import { isValidReceiptSrc } from '../../utils/validation';
import { Modal } from '../ui/Modal';

interface MovementDetailModalProps {
  movement: Movement | null;
  darkMode: boolean;
  theme: ThemeClasses;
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
  onClose,
  onOpenInLedger,
  onEdit,
  onMarkReturned,
  onMarkPaid,
  onPreviewReceipt,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!movement) return null;
  const receiptLoadError = Boolean(movement.receiptImage && failedSrc === movement.receiptImage);

  return (
    <Modal open={Boolean(movement)} onClose={onClose} title={movement.concept} maxWidthClass="max-w-lg" theme={theme}>
      <div className="flex flex-wrap items-center gap-1.5 -mt-1">
        {movement.pendingReturn ? (
          <span className={`px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-extrabold uppercase ${theme.amberText}`}>
            Pendent retornar a {movement.member}
          </span>
        ) : movement.status === 'pendent' ? (
          <span className={`px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-[10px] font-extrabold uppercase ${theme.roseText}`}>
            Factura / Despesa pendent de pagar
          </span>
        ) : (
          <span className={`px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-extrabold uppercase ${theme.emeraldText}`}>
            Liquidat
          </span>
        )}
        <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${theme.pill}`}>
          {movement.category}
        </span>
      </div>

      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${theme.subCard}`}>
        <div>
          <div className={`text-[11px] font-bold ${theme.muted}`}>Import del moviment</div>
          <div className={`text-xs mt-0.5 ${theme.muted}`}>
            Data:{' '}
            <strong className={darkMode ? 'text-white' : 'text-[#14200f]'}>
              {formatDateShort(movement.date)}
            </strong>
          </div>
        </div>
        <div
          className={`font-display font-black text-2xl num-tabular shrink-0 ${
            movement.type === 'ingres' ? theme.incomeText : theme.expenseText
          }`}
        >
          {movement.type === 'ingres' ? formatPosEUR(movement.amount) : formatNegEUR(movement.amount)}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Acte associat</div>
          <div className="font-bold mt-0.5">{movement.act}</div>
        </div>
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Esdeveniment</div>
          <div className="font-bold mt-0.5">{movement.esdeveniment || DEFAULT_EVENT_LABEL}</div>
        </div>
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Mètode de pagament</div>
          <div className="font-bold mt-0.5">{movement.paymentMethod}</div>
        </div>
        <div className={`p-3 rounded-xl border ${theme.subCard}`}>
          <div className={theme.muted}>Membre / Responsable</div>
          <div className="font-bold mt-0.5">{movement.member || 'Tresoreria'}</div>
        </div>
      </div>

      {movement.notes && (
        <div className={`p-3 rounded-xl border text-xs ${theme.subCard}`}>
          <div className={`font-bold mb-0.5 ${theme.muted}`}>Notes i observacions</div>
          <div>{movement.notes}</div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className={`text-[11px] font-bold ${theme.muted}`}>Justificant / Tiquet adjunt</div>
        {isValidReceiptSrc(movement.receiptImage) && !receiptLoadError ? (
          <img
            src={movement.receiptImage}
            alt={`Tiquet de ${movement.concept}`}
            onClick={() => onPreviewReceipt(movement)}
            onError={() => setFailedSrc(movement.receiptImage || null)}
            className="w-full max-h-52 object-contain rounded-2xl bg-black/80 border border-yellow-400/30 cursor-pointer"
          />
        ) : (
          <div className={`p-4 rounded-2xl border border-dashed flex items-center gap-3 text-xs ${theme.subCard}`}>
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.pill}`}>
              <Image className={`w-4 h-4 ${theme.muted}`} />
            </div>
            <div>
              <div className="font-bold">Sense tiquet adjunt</div>
              <div className={`text-[11px] ${theme.muted}`}>
                {receiptLoadError
                  ? 'No s’ha pogut carregar el fitxer del tiquet, però les dades comptables estan verificades.'
                  : 'Pots adjuntar una foto del tiquet editant aquest moviment.'}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => {
            const concept = movement.concept;
            onClose();
            onOpenInLedger({ query: concept });
          }}
          className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill} hover:border-yellow-400`}
        >
          Veure al Llibre
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onEdit(movement);
          }}
          className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill} hover:border-yellow-400`}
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
            className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-xs font-extrabold cursor-pointer"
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
            className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#091107] text-xs font-extrabold cursor-pointer"
          >
            Marcar pagat
          </button>
        )}
      </div>
    </Modal>
  );
};
