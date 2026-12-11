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
          <div className={`text-xs font-semibold ${theme.muted}`}>Import total verificat</div>
          <div className={`text-[11px] mt-0.5 ${theme.muted}`}>
            {data.movements.length} moviments inclosos en aquesta mètrica
          </div>
        </div>
        <div
          className={`font-display font-extrabold text-2xl sm:text-3xl num-tabular shrink-0 ${
            data.total === 0
              ? theme.muted
              : data.tone === 'positive'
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
        <div className={`text-xs font-semibold ${theme.muted}`}>Desglòs per partides</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {data.partidas.map((p) => (
            <div
              key={p.label}
              className={`p-3 rounded-xl border flex items-start justify-between gap-2 text-xs h-full ${theme.subCard}`}
            >
              <div className="min-w-0">
                <div className="font-semibold leading-snug">{p.label}</div>
                <div className={`text-[11px] mt-0.5 ${theme.muted}`}>{p.count} apunts</div>
              </div>
              <span
                className={`font-display font-bold num-tabular shrink-0 ${
                  p.amount === 0
                    ? theme.muted
                    : p.tone === 'positive'
                    ? theme.incomeText
                    : p.tone === 'negative'
                    ? theme.expenseText
                    : theme.accentText
                }`}
              >
                {p.amount === 0
                  ? formatEUR(0)
                  : p.tone === 'positive'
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
          <span className={`text-xs font-semibold ${theme.muted}`}>Moviments inclosos</span>
          <span className={`text-[11px] ${theme.muted}`}>Prem un apunt per veure la fitxa</span>
        </div>
        <div
          className={`max-h-60 overflow-y-auto custom-scroll rounded-2xl border divide-y text-xs ${theme.subCard} ${theme.divideList}`}
        >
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
                  <div className="font-semibold truncate">{m.concept}</div>
                  <div className={`text-[11px] truncate ${theme.muted}`}>
                    {formatDateShort(m.date)} · {m.act} · {m.paymentMethod}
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
            ))
          )}
        </div>
      </div>

      <div className={`flex flex-wrap items-center justify-end gap-2 pt-3 border-t ${theme.divider}`}>
        <button
          type="button"
          onClick={onClose}
          className={`px-4 py-2 rounded-xl text-xs cursor-pointer ${theme.secondaryBtn}`}
        >
          Tancar
        </button>
        <button
          type="button"
          onClick={() => onOpenMovements(data.filterPreset)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs cursor-pointer transition ${theme.primaryBtn}`}
        >
          <span>Obrir al llibre de moviments</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </Modal>
  );
};
