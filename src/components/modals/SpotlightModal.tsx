import React, { useMemo, useState } from 'react';
import { Command, CornerDownLeft } from 'lucide-react';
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

interface FlatItem {
  id: string;
  run: () => void;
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
  const [navState, setNavState] = useState<{ query: string; index: number }>({ query, index: 0 });

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const quickActions = [
      { id: 'qa-new', label: 'Registrar nou moviment (+ Ingrés / - Despesa)', badge: 'Acció', action: onNewMovement },
      { id: 'qa-bar', label: 'Arqueig i Tancament de Barra (Calculadora)', badge: 'Eina', action: onOpenBarClose },
      { id: 'qa-cap', label: 'Escanejar tiquet amb OCR intel·ligent', badge: 'OCR', action: onOpenReceiptCapture },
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

  const flatItems = useMemo<FlatItem[]>(() => {
    const list: FlatItem[] = [];
    results.actions.forEach((a) =>
      list.push({
        id: a.id,
        run: () => {
          onClose();
          a.action();
        },
      })
    );
    results.acts.forEach((a) =>
      list.push({
        id: `act-${a.id}`,
        run: () => {
          onClose();
          onOpenActMovements({ act: a.name });
        },
      })
    );
    results.movs.forEach((m) =>
      list.push({
        id: `mov-${m.id}`,
        run: () => {
          onClose();
          onSelectMovement(m);
        },
      })
    );
    return list;
  }, [results, onClose, onOpenActMovements, onSelectMovement]);

  const activeIndex =
    navState.query === query && navState.index < flatItems.length ? navState.index : 0;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setNavState({ query, index: (activeIndex + 1) % flatItems.length });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setNavState({ query, index: (activeIndex - 1 + flatItems.length) % flatItems.length });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flatItems[activeIndex]?.run();
    }
  };

  const activeId = flatItems[activeIndex]?.id;

  return (
    <Modal open={open} onClose={onClose} maxWidthClass="max-w-xl" alignTop hideHeader theme={theme}>
      <div className={`specular-top flex items-center gap-3 px-4 py-3.5 border-b ${theme.divider}`}>
        <Command className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
        <input
          id="spotlight-search-input"
          name="spotlightQuery"
          type="text"
          autoFocus
          value={query}
          onChange={(e) => {
            onChangeQuery(e.target.value);
            setNavState({ query: e.target.value, index: 0 });
          }}
          onKeyDown={handleInputKeyDown}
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

      <div className="max-h-[60dvh] overflow-y-auto custom-scroll p-3 space-y-4 text-xs">
        {results.actions.length > 0 && (
          <div className="space-y-1">
            <div className={`px-2 text-[11px] font-semibold ${theme.muted}`}>Accions ràpides</div>
            {results.actions.map((act) => {
              const isSelected = activeId === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onMouseEnter={() => {
                    const idx = flatItems.findIndex((i) => i.id === act.id);
                    if (idx >= 0) setNavState({ query, index: idx });
                  }}
                  onClick={() => {
                    onClose();
                    act.action();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl font-semibold text-left transition cursor-pointer ${
                    isSelected ? theme.warningBtn : theme.subtleHover
                  }`}
                >
                  <span className="truncate">{act.label}</span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] border shrink-0 ${theme.pill}`}>
                    {act.badge}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {results.acts.length > 0 && (
          <div className="space-y-1">
            <div className={`px-2 text-[11px] font-semibold ${theme.muted}`}>Actes i projectes</div>
            {results.acts.map((a) => {
              const itemId = `act-${a.id}`;
              const isSelected = activeId === itemId;
              return (
                <button
                  key={a.id}
                  type="button"
                  onMouseEnter={() => {
                    const idx = flatItems.findIndex((i) => i.id === itemId);
                    if (idx >= 0) setNavState({ query, index: idx });
                  }}
                  onClick={() => {
                    onClose();
                    onOpenActMovements({ act: a.name });
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    isSelected ? theme.warningBtn : theme.subtleHover
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{a.name}</div>
                    <div className={`text-[11px] ${theme.muted}`}>
                      {formatDateShort(a.date)} · {a.movements.length} apunts
                    </div>
                  </div>
                  <span
                    className={`font-display font-bold num-tabular shrink-0 ${
                      a.balanc >= 0 ? theme.incomeText : theme.expenseText
                    }`}
                  >
                    {formatSignedEUR(a.balanc)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {results.movs.length > 0 && (
          <div className="space-y-1">
            <div className={`px-2 text-[11px] font-semibold ${theme.muted}`}>Moviments comptables</div>
            {results.movs.map((m) => {
              const itemId = `mov-${m.id}`;
              const isSelected = activeId === itemId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onMouseEnter={() => {
                    const idx = flatItems.findIndex((i) => i.id === itemId);
                    if (idx >= 0) setNavState({ query, index: idx });
                  }}
                  onClick={() => {
                    onClose();
                    onSelectMovement(m);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    isSelected ? theme.warningBtn : theme.subtleHover
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold truncate">{m.concept}</div>
                    <div className={`text-[11px] truncate ${theme.muted}`}>
                      {formatDateShort(m.date)} · {m.act}
                    </div>
                  </div>
                  <span
                    className={`font-display font-bold num-tabular shrink-0 ${
                      m.type === 'ingres' ? theme.incomeText : theme.expenseText
                    }`}
                  >
                    {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {flatItems.length === 0 && (
          <div className={`p-6 text-center ${theme.muted}`}>Cap resultat trobat per «{query}».</div>
        )}
      </div>

      {/* Peu de dreceres de teclat (estil Raycast / Linear) */}
      <div className={`px-4 py-2 border-t flex items-center justify-between text-[11px] ${theme.divider} ${theme.muted}`}>
        <div className="flex items-center gap-3">
          <span>↑↓ Navegar</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" /> Obrir
          </span>
        </div>
        <span>ESC Tancar</span>
      </div>
    </Modal>
  );
};
