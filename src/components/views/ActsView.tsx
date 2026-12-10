import React from 'react';
import { Calculator, Edit3, Plus, Share2, Trash2 } from 'lucide-react';
import type { ActProject, ActWithTotals, MovementFilters, ThemeClasses } from '../../types/treasury';
import { buildActWhatsAppText, openWhatsAppWithText } from '../../utils/calculations';
import {
  formatDateShort,
  formatEUR,
  formatNegEUR,
  formatPosEUR,
  formatSignedEUR,
} from '../../utils/formatters';

interface ActsViewProps {
  darkMode: boolean;
  theme: ThemeClasses;
  actsWithTotals: ActWithTotals[];
  onOpenBarClose: () => void;
  onNewAct: () => void;
  onEditAct: (act: ActProject) => void;
  onDeleteAct: (act: ActWithTotals) => void;
  onOpenMovementsForAct: (preset: Partial<MovementFilters>) => void;
  onNewMovementForAct: (actName: string) => void;
}

export const ActsView: React.FC<ActsViewProps> = ({
  darkMode,
  theme,
  actsWithTotals,
  onOpenBarClose,
  onNewAct,
  onEditAct,
  onDeleteAct,
  onOpenMovementsForAct,
  onNewMovementForAct,
}) => {
  return (
    <div className="space-y-5 animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black">Gestió d’Actes i Barres</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Control de pressupost, tancament de barres i balanç de cada projecte
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBarClose}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${theme.pill} hover:border-emerald-400`}
          >
            <Calculator className="w-4 h-4 text-emerald-500" />
            <span>Arqueig Barra</span>
          </button>
          <button
            type="button"
            onClick={onNewAct}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nou acte</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {actsWithTotals.map((act) => {
          const progressColor =
            act.budgetPercent > 100
              ? 'bg-rose-500'
              : act.budgetPercent >= 75
              ? 'bg-amber-400'
              : 'bg-emerald-500';

          return (
            <div
              key={act.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition duration-200 ${theme.card} ${theme.cardHover}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${theme.accentBadge}`}>
                      {formatDateShort(act.date)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        act.status === 'Actiu'
                          ? `bg-emerald-500/15 ${theme.emeraldText}`
                          : darkMode
                          ? 'bg-white/10 text-white/65'
                          : 'bg-[#14200f]/10 text-[#14200f]/70'
                      }`}
                    >
                      {act.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-display font-black text-base num-tabular ${
                        act.balanc >= 0 ? theme.incomeText : theme.expenseText
                      }`}
                    >
                      {formatSignedEUR(act.balanc)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditAct(act)}
                      aria-label={`Editar acte ${act.name}`}
                      className={`p-1.5 rounded-lg border transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                      title="Editar acte i pressupost"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAct(act)}
                      aria-label={`Eliminar acte ${act.name}`}
                      className={`p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 transition cursor-pointer ${theme.expenseText}`}
                      title="Eliminar acte"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-display font-black text-lg">{act.name}</h3>
                {act.description && <p className={`text-xs mt-1 ${theme.muted}`}>{act.description}</p>}

                {act.budget > 0 && (
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className={`truncate ${theme.muted}`}>
                        Pressupost despesa: <span className={theme.expenseText}>{formatNegEUR(act.despeses)}</span> /{' '}
                        {formatEUR(act.budget)}
                      </span>
                      <span
                        className={`num-tabular shrink-0 ${
                          act.budgetPercent > 100 ? theme.expenseText : theme.accentText
                        }`}
                      >
                        {act.budgetPercent}%
                      </span>
                    </div>
                    <div className={`w-full h-2 rounded-full overflow-hidden ${darkMode ? 'bg-black/30' : 'bg-[#14200f]/10'}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
                        style={{ width: `${Math.min(act.budgetPercent, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className={`grid grid-cols-3 gap-2 pt-3 border-t text-xs ${theme.divider}`}>
                  <div className={`p-2 sm:p-2.5 rounded-xl border min-w-0 ${theme.subCard}`}>
                    <div className={`text-[10px] sm:text-xs ${theme.muted}`}>Ingressos</div>
                    <div className={`font-bold num-tabular mt-0.5 truncate ${theme.incomeText}`}>
                      {formatPosEUR(act.ingressos)}
                    </div>
                  </div>
                  <div className={`p-2 sm:p-2.5 rounded-xl border min-w-0 ${theme.subCard}`}>
                    <div className={`text-[10px] sm:text-xs ${theme.muted}`}>Despeses</div>
                    <div className={`font-bold num-tabular mt-0.5 truncate ${theme.expenseText}`}>
                      {formatNegEUR(act.despeses)}
                    </div>
                  </div>
                  <div className={`p-2 sm:p-2.5 rounded-xl border min-w-0 ${theme.subCard}`}>
                    <div className={`text-[10px] sm:text-xs ${theme.muted}`}>Moviments</div>
                    <div className="font-bold num-tabular mt-0.5">{act.movements.length}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenMovementsForAct({ act: act.name })}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                  >
                    Veure moviments
                  </button>
                  <button
                    type="button"
                    onClick={() => onNewMovementForAct(act.name)}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${theme.warningBtn}`}
                  >
                    + Apunt
                  </button>
                  <button
                    type="button"
                    onClick={() => openWhatsAppWithText(buildActWhatsAppText(act))}
                    className="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] text-xs font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
                    title="Enviar balanç de l'acte per WhatsApp"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
