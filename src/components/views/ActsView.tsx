import React from 'react';
import { AlertTriangle, Calculator, Edit3, Plus, Share2, Trash2, TrendingUp } from 'lucide-react';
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Actes i barres</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Control de pressupostos, tancament de barres i balanç de cada projecte
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBarClose}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
          >
            <Calculator className={`w-4 h-4 ${theme.accentText}`} />
            <span>Arqueig barra</span>
          </button>
          <button
            type="button"
            onClick={onNewAct}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${theme.primaryBtn}`}
          >
            <Plus className="w-4 h-4" />
            <span>Nou acte</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {actsWithTotals.map((act, idx) => {
          const progressGradient =
            act.budgetPercent > 100
              ? 'bg-gradient-to-r from-rose-500 to-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.45)]'
              : act.budgetPercent >= 75
              ? 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
              : 'bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.35)]';

          const topAccentGradient =
            act.balanc > 0
              ? 'from-transparent via-emerald-400/75 to-transparent'
              : act.balanc < 0
              ? 'from-transparent via-rose-400/75 to-transparent'
              : 'from-transparent via-[#EAB308]/60 to-transparent';

          const roiMultiple =
            act.despeses > 0 && act.ingressos > 0
              ? Math.round((act.ingressos / act.despeses) * 10) / 10
              : null;
          const budgetWarning = act.budget > 0 && act.budgetPercent >= 85;

          return (
            <div
              key={act.id}
              style={{ '--stagger-delay': `${Math.min(idx * 45, 220)}ms` } as React.CSSProperties}
              className={`relative overflow-hidden rounded-2xl border p-5 flex flex-col justify-between gap-4 transition duration-150 animate-stagger ${theme.card} ${theme.cardHover}`}
            >
              {/* Línia de signatura superior segons rendibilitat */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r ${topAccentGradient}`}
              />
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[11px] font-semibold num-tabular ${theme.muted}`}>
                      {formatDateShort(act.date)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        act.status === 'Actiu'
                          ? `bg-emerald-500/12 ${theme.emeraldText}`
                          : `${theme.subCard} border ${theme.muted}`
                      }`}
                    >
                      {act.status}
                    </span>
                    {roiMultiple !== null && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold num-tabular ${
                          roiMultiple >= 1
                            ? `bg-emerald-500/10 ${theme.incomeText}`
                            : `bg-rose-500/10 ${theme.expenseText}`
                        }`}
                        title="Relació ingressos / despeses de l'acte"
                      >
                        <TrendingUp className="w-2.5 h-2.5" />
                        Retorn {roiMultiple.toFixed(1).replace('.', ',')}×
                      </span>
                    )}
                    {budgetWarning && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          act.budgetPercent > 100
                            ? `bg-rose-500/12 ${theme.expenseText}`
                            : `bg-amber-500/12 ${theme.amberText}`
                        }`}
                      >
                        <AlertTriangle className="w-2.5 h-2.5" />
                        {act.budgetPercent > 100 ? 'Pressupost superat' : '≥85% pressupost'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`font-display font-bold text-base num-tabular mr-1 ${
                        act.balanc === 0
                          ? theme.muted
                          : act.balanc > 0
                          ? theme.incomeText
                          : theme.expenseText
                      }`}
                    >
                      {act.balanc === 0 ? formatEUR(0) : formatSignedEUR(act.balanc)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditAct(act)}
                      aria-label={`Editar acte ${act.name}`}
                      className={`p-1.5 rounded-lg transition cursor-pointer ${theme.muted} hover:text-current ${theme.subtleHover}`}
                      title="Editar acte i pressupost"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAct(act)}
                      aria-label={`Eliminar acte ${act.name}`}
                      className={`p-1.5 rounded-lg transition cursor-pointer ${theme.muted} hover:text-rose-500 hover:bg-rose-500/10`}
                      title="Eliminar acte"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className="font-display font-bold text-lg leading-snug">{act.name}</h2>
                  {act.description && <p className={`text-xs mt-0.5 line-clamp-2 ${theme.muted}`}>{act.description}</p>}
                </div>

                {act.budget > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                      <span className={`truncate ${theme.muted}`}>
                        Pressupost: {formatNegEUR(act.despeses)} / {formatEUR(act.budget)}
                      </span>
                      <span
                        className={`num-tabular font-bold shrink-0 ${
                          act.budgetPercent > 100 ? theme.expenseText : theme.muted
                        }`}
                      >
                        {act.budgetPercent}%
                      </span>
                    </div>
                    <div
                      className={`relative w-full h-2 rounded-full overflow-hidden ${
                        darkMode ? 'bg-white/[0.08]' : 'bg-[#E2E7DF]'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${progressGradient}`}
                        style={{ width: `${Math.min(act.budgetPercent, 100)}%` }}
                      />
                      {/* Marques subtils de 25%, 50%, 75% per lectura ràpida */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex justify-evenly"
                      >
                        <span className={`w-px h-full ${darkMode ? 'bg-[#090C0A]/45' : 'bg-white/60'}`} />
                        <span className={`w-px h-full ${darkMode ? 'bg-[#090C0A]/45' : 'bg-white/60'}`} />
                        <span className={`w-px h-full ${darkMode ? 'bg-[#090C0A]/45' : 'bg-white/60'}`} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Peu alineat sense efecte "caixa dins de caixa" */}
              <div className="mt-auto space-y-3">
                <div className={`grid grid-cols-3 divide-x pt-3 border-t text-xs ${theme.divider} ${theme.divideList}`}>
                  <div className="pr-2.5 min-w-0">
                    <div className={`text-[11px] ${theme.muted}`}>Ingressos</div>
                    <div
                      className={`font-semibold num-tabular mt-0.5 truncate ${
                        act.ingressos === 0 ? theme.muted : theme.incomeText
                      }`}
                    >
                      {formatPosEUR(act.ingressos)}
                    </div>
                  </div>
                  <div className="px-2.5 min-w-0">
                    <div className={`text-[11px] ${theme.muted}`}>Despeses</div>
                    <div
                      className={`font-semibold num-tabular mt-0.5 truncate ${
                        act.despeses === 0 ? theme.muted : theme.expenseText
                      }`}
                    >
                      {formatNegEUR(act.despeses)}
                    </div>
                  </div>
                  <div className="pl-2.5 min-w-0">
                    <div className={`text-[11px] ${theme.muted}`}>Apunts</div>
                    <div className="font-semibold num-tabular mt-0.5">{act.movements.length}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenMovementsForAct({ act: act.name })}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
                  >
                    Veure moviments
                  </button>
                  <button
                    type="button"
                    onClick={() => onNewMovementForAct(act.name)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${theme.warningBtn}`}
                  >
                    + Apunt
                  </button>
                  <button
                    type="button"
                    onClick={() => openWhatsAppWithText(buildActWhatsAppText(act))}
                    aria-label={`Compartir balanç de ${act.name} per WhatsApp`}
                    className={`py-2 px-3 rounded-xl text-xs inline-flex items-center gap-1.5 transition cursor-pointer ${theme.whatsappBtn}`}
                    title="Compartir balanç per WhatsApp"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">WhatsApp</span>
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
