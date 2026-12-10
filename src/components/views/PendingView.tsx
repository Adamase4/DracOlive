import React from 'react';
import { AlertTriangle, HandCoins, Share2 } from 'lucide-react';
import type { Movement, ThemeClasses, TreasuryStats } from '../../types/treasury';
import { formatDateShort, formatNegEUR } from '../../utils/formatters';

interface PendingViewProps {
  theme: ThemeClasses;
  stats: TreasuryStats;
  onSelectMovement: (mov: Movement) => void;
  onMarkReturned: (mov: Movement) => void;
  onMarkPaid: (mov: Movement) => void;
  onShareWhatsApp: () => void;
}

export const PendingView: React.FC<PendingViewProps> = ({
  theme,
  stats,
  onSelectMovement,
  onMarkReturned,
  onMarkPaid,
  onShareWhatsApp,
}) => {
  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black">Liquidació de Pendents i Retorns</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Control de despeses avançades per membres de la colla i factures pendents de transferència
          </p>
        </div>
        <button
          type="button"
          onClick={onShareWhatsApp}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs transition cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>Enviar llista de pendents per WhatsApp</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl border p-5 space-y-4 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HandCoins className="w-5 h-5 text-amber-500 shrink-0" />
              <h3 className="font-display font-extrabold text-base">Retorns pendents a membres</h3>
            </div>
            <span className={`font-display font-black num-tabular shrink-0 ${theme.expenseText}`}>
              {formatNegEUR(stats.retornsPendentsTotal)}
            </span>
          </div>

          {stats.retornsList.length === 0 ? (
            <p className={`text-xs ${theme.muted}`}>Cap import pendent de retornar a membres.</p>
          ) : (
            <div className="space-y-3">
              {stats.retornsList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectMovement(item)}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition ${theme.subCard} hover:border-amber-400/60`}
                >
                  <div className="min-w-0">
                    <div className={`text-[10px] font-extrabold uppercase ${theme.amberText}`}>
                      Retornar a {item.member}
                    </div>
                    <div className="font-bold text-sm truncate">{item.concept}</div>
                    <div className={`text-xs truncate ${theme.muted}`}>
                      {formatDateShort(item.date)} · {item.act}
                    </div>
                  </div>
                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={`font-display font-black text-base num-tabular ${theme.expenseText}`}>
                      {formatNegEUR(item.amount)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectMovement(item)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${theme.pill}`}
                      >
                        Veure
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkReturned(item)}
                        className="px-3 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs cursor-pointer"
                      >
                        Marcar retornat
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`rounded-2xl border p-5 space-y-4 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
              <h3 className="font-display font-extrabold text-base">Factures pendents de pagar</h3>
            </div>
            <span className={`font-display font-black num-tabular shrink-0 ${theme.expenseText}`}>
              {formatNegEUR(stats.facturesPendentsTotal)}
            </span>
          </div>

          {stats.facturesList.length === 0 ? (
            <p className={`text-xs ${theme.muted}`}>Totes les factures de proveïdors estan pagades.</p>
          ) : (
            <div className="space-y-3">
              {stats.facturesList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectMovement(item)}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition ${theme.subCard} hover:border-rose-400/60`}
                >
                  <div className="min-w-0">
                    <div className={`text-[10px] font-extrabold uppercase ${theme.roseText}`}>
                      {item.category}
                    </div>
                    <div className="font-bold text-sm truncate">{item.concept}</div>
                    <div className={`text-xs truncate ${theme.muted}`}>
                      {formatDateShort(item.date)} · {item.act}
                    </div>
                  </div>
                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={`font-display font-black text-base num-tabular ${theme.expenseText}`}>
                      {formatNegEUR(item.amount)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectMovement(item)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${theme.pill}`}
                      >
                        Veure
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkPaid(item)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#091107] font-extrabold text-xs cursor-pointer"
                      >
                        Marcar pagat
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
