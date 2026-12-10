import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { KpiBreakdownData, Movement, MovementFilters, ThemeClasses } from '../../types/treasury';
import { formatDateShort, formatEUR, formatNegEUR, formatPosEUR } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface KpiBreakdownModalProps {
  data: KpiBreakdownData | null;
  theme: ThemeClasses;
  onClose: () => void;
  onSelectMovement: (mov: Movement) => void;
  onOpenMovements: (preset: Partial<MovementFilters>) => void;
}

export const KpiBreakdownModal: React.FC<KpiBreakdownModalProps> = ({
  data,
  theme,
  onClose,
  onSelectMovement,
  onOpenMovements,
}) => {
  if (!data) return null;

  return (
    <Modal
      open={Boolean(data)}
      onClose={onClose}
      title={data.title}
      subtitle={data.subtitle}
      maxWidthClass="max-w-2xl"
      theme={theme}
    >
      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${theme.subCard}`}>
        <div>
          <div className={`text-xs font-bold ${theme.muted}`}>Import total verificat</div>
          <div className={`text-[11px] mt-0.5 ${theme.muted}`}>
            {data.movements.length} moviments inclosos en aquesta mètrica
          </div>
        </div>
        <div
          className={`font-display font-black text-2xl sm:text-3xl num-tabular shrink-0 ${
            data.tone === 'positive'
              ? theme.incomeText
              : data.tone === 'negative'
              ? theme.expenseText
              : data.tone === 'sky'
              ? theme.skyText
              : theme.accentText
          }`}
        >
          {data.key === 'ingressos'
            ? formatPosEUR(data.total)
            : data.key === 'despeses'
            ? formatNegEUR(data.total)
            : formatEUR(data.total)}
        </div>
      </div>

      <div className="space-y-2">
        <div className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
          Desglòs per partides
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {data.partidas.map((p) => (
            <div
              key={p.label}
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${theme.subCard}`}
            >
              <div className="min-w-0">
                <div className="font-bold leading-snug">{p.label}</div>
                <div className={`text-[10px] ${theme.muted}`}>{p.count} apunts</div>
              </div>
              <span
                className={`font-display font-black num-tabular shrink-0 ${
                  p.tone === 'positive'
                    ? theme.incomeText
                    : p.tone === 'negative'
                    ? theme.expenseText
                    : theme.accentText
                }`}
              >
                {p.tone === 'positive'
                  ? formatPosEUR(p.amount)
                  : p.tone === 'negative'
                  ? formatNegEUR(p.amount)
                  : formatEUR(p.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
            Moviments que integren la mètrica
          </span>
          <span className={`text-[10px] ${theme.muted}`}>Prem un apunt per veure la fitxa</span>
        </div>
        <div className={`max-h-60 overflow-y-auto rounded-2xl border divide-y text-xs ${theme.subCard} ${theme.divideList}`}>
          {data.movements.length === 0 ? (
            <div className={`p-6 text-center ${theme.muted}`}>
              Cap moviment registrat en aquesta mètrica (0,00 €)
            </div>
          ) : (
            data.movements.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectMovement(m);
                }}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${theme.subtleHover}`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">{m.concept}</div>
                  <div className={`text-[10px] truncate ${theme.muted}`}>
                    {formatDateShort(m.date)} · {m.act} · {m.paymentMethod}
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
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill}`}
        >
          Tancar
        </button>
        <button
          type="button"
          onClick={() => onOpenMovements(data.filterPreset)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-xs font-extrabold cursor-pointer transition"
        >
          <span>Obrir al Llibre de Moviments</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </Modal>
  );
};
