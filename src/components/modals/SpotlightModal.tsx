import React, { useMemo } from 'react';
import { Command } from 'lucide-react';
import type { ActWithTotals, Movement, MovementFilters, TabId, ThemeClasses } from '../../types/treasury';
import {
  formatDateShort,
  formatNegEUR,
  formatPosEUR,
  formatSignedEUR,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface SpotlightModalProps {
  open: boolean;
  query: string;
  theme: ThemeClasses;
  actsWithTotals: ActWithTotals[];
  movements: Movement[];
  onChangeQuery: (q: string) => void;
  onClose: () => void;
  onNewMovement: () => void;
  onOpenBarClose: () => void;
  onOpenReceiptCapture: () => void;
  onSelectTab: (tab: TabId) => void;
  onPrintActa: () => void;
  onOpenActMovements: (preset: Partial<MovementFilters>) => void;
  onSelectMovement: (mov: Movement) => void;
}

export const SpotlightModal: React.FC<SpotlightModalProps> = ({
  open,
  query,
  theme,
  actsWithTotals,
  movements,
  onChangeQuery,
  onClose,
  onNewMovement,
  onOpenBarClose,
  onOpenReceiptCapture,
  onSelectTab,
  onPrintActa,
  onOpenActMovements,
  onSelectMovement,
}) => {
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const quickActions = [
      { id: 'qa-new', label: 'Registrar nou moviment (+ Ingrés / - Despesa)', badge: 'Acció', action: onNewMovement },
      { id: 'qa-bar', label: 'Arqueig i Tancament de Barra (Calculadora)', badge: 'Eina', action: onOpenBarClose },
      { id: 'qa-cap', label: 'Capturar o adjuntar foto de tiquet', badge: 'Eina', action: onOpenReceiptCapture },
      { id: 'qa-pend', label: 'Liquidar retorns i factures pendents', badge: 'Vista', action: () => onSelectTab('pendents') },
      { id: 'qa-pdf', label: 'Generar Acta Econòmica en PDF', badge: 'Informe', action: onPrintActa },
    ];

    if (!q) {
      return {
        actions: quickActions,
        acts: actsWithTotals.slice(0, 3),
        movs: movements.slice(0, 4),
      };
    }

    return {
      actions: quickActions.filter((a) => a.label.toLowerCase().includes(q)),
      acts: actsWithTotals
        .filter((a) => a.name.toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q))
        .slice(0, 4),
      movs: movements
        .filter(
          (m) =>
            (m.concept || '').toLowerCase().includes(q) ||
            (m.act || '').toLowerCase().includes(q) ||
            (m.esdeveniment || '').toLowerCase().includes(q) ||
            (m.member || '').toLowerCase().includes(q) ||
            (m.category || '').toLowerCase().includes(q)
        )
        .slice(0, 6),
    };
  }, [query, actsWithTotals, movements, onNewMovement, onOpenBarClose, onOpenReceiptCapture, onSelectTab, onPrintActa]);

  return (
    <Modal open={open} onClose={onClose} maxWidthClass="max-w-xl" alignTop hideHeader theme={theme}>
      <div className={`flex items-center gap-3 px-4 py-3.5 border-b ${theme.divider}`}>
        <Command className="w-4 h-4 text-yellow-500 shrink-0" />
        <input
          id="spotlight-search-input"
          name="spotlightQuery"
          type="text"
          autoFocus
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          placeholder="Escriu per cercar moviments, actes o llançar accions..."
          aria-label="Cerca ràpida Spotlight"
          className="w-full bg-transparent text-sm outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${theme.pill}`}
        >
          ESC
        </button>
      </div>

      <div className="max-h-[65dvh] overflow-y-auto p-3 space-y-4 text-xs">
        {results.actions.length > 0 && (
          <div className="space-y-1">
            <div className={`px-2 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
              Accions Ràpides
            </div>
            {results.actions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  onClose();
                  act.action();
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-yellow-400/15 font-bold text-left transition cursor-pointer"
              >
                <span className="truncate">{act.label}</span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] border shrink-0 ${theme.pill}`}>
                  {act.badge}
                </span>
              </button>
            ))}
          </div>
        )}

        {results.acts.length > 0 && (
          <div className="space-y-1">
            <div className={`px-2 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
              Actes i Projectes
            </div>
            {results.acts.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  onClose();
                  onOpenActMovements({ act: a.name });
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${theme.subtleHover}`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">{a.name}</div>
                  <div className={`text-[11px] ${theme.muted}`}>
                    {formatDateShort(a.date)} · {a.movements.length} apunts
                  </div>
                </div>
                <span
                  className={`font-display font-black num-tabular shrink-0 ${
                    a.balanc >= 0 ? theme.incomeText : theme.expenseText
                  }`}
                >
                  {formatSignedEUR(a.balanc)}
                </span>
              </button>
            ))}
          </div>
        )}

        {results.movs.length > 0 && (
          <div className="space-y-1">
            <div className={`px-2 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
              Moviments Comptables
            </div>
            {results.movs.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectMovement(m);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${theme.subtleHover}`}
              >
                <div className="min-w-0 pr-2">
                  <div className="font-bold truncate">{m.concept}</div>
                  <div className={`text-[11px] truncate ${theme.muted}`}>
                    {formatDateShort(m.date)} · {m.act}
                  </div>
                </div>
                <span
                  className={`font-display font-black num-tabular shrink-0 ${
                    m.type === 'ingres' ? theme.incomeText : theme.expenseText
                  }`}
                >
                  {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                </span>
              </button>
            ))}
          </div>
        )}

        {results.actions.length === 0 && results.acts.length === 0 && results.movs.length === 0 && (
          <div className={`p-6 text-center ${theme.muted}`}>Cap resultat trobat per «{query}».</div>
        )}
      </div>
    </Modal>
  );
};
