import React from 'react';
import { AlertTriangle, CheckCircle2, HandCoins, Share2 } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Pendents i retorns</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Despeses avançades per membres de la colla i factures pendents de transferència
          </p>
        </div>
        <button
          type="button"
          onClick={onShareWhatsApp}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${theme.whatsappBtn}`}
        >
          <Share2 className="w-4 h-4" />
          <span>Compartir llista per WhatsApp</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Retorns pendents */}
        <div className={`rounded-2xl border p-5 flex flex-col gap-4 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HandCoins
                className={`w-5 h-5 shrink-0 ${
                  stats.retornsList.length > 0 ? theme.amberText : theme.incomeText
                }`}
              />
              <h2 className="font-display font-bold text-base">Retorns pendents a membres</h2>
            </div>
            <span
              className={`font-display font-bold num-tabular shrink-0 ${
                stats.retornsPendentsTotal > 0 ? theme.expenseText : theme.muted
              }`}
            >
              {formatNegEUR(stats.retornsPendentsTotal)}
            </span>
          </div>

          {stats.retornsList.length === 0 ? (
            <div className={`flex-1 min-h-[140px] rounded-xl border p-6 flex flex-col items-center justify-center text-center gap-2 ${theme.subCard}`}>
              <CheckCircle2 className={`w-6 h-6 ${theme.incomeText}`} />
              <div className="font-semibold text-sm">Cap retorn pendent</div>
              <p className={`text-xs max-w-xs ${theme.muted}`}>
                Tots els avançaments dels membres de la colla estan liquidats.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.retornsList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectMovement(item)}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition ${theme.subCard} hover:border-amber-500/45`}
                >
                  <div className="min-w-0">
                    <div className={`text-[11px] font-semibold ${theme.amberText}`}>
                      Retornar a {item.member}
                    </div>
                    <div className="font-semibold text-sm truncate mt-0.5">{item.concept}</div>
                    <div className={`text-xs truncate ${theme.muted}`}>
                      {formatDateShort(item.date)} · {item.act}
                    </div>
                  </div>
                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={`font-display font-bold text-base num-tabular ${theme.expenseText}`}>
                      {formatNegEUR(item.amount)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectMovement(item)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${theme.secondaryBtn}`}
                      >
                        Veure
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkReturned(item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${theme.warningBtn}`}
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

        {/* Factures pendents */}
        <div className={`rounded-2xl border p-5 flex flex-col gap-4 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {stats.facturesList.length > 0 ? (
                <AlertTriangle className={`w-5 h-5 shrink-0 ${theme.expenseText}`} />
              ) : (
                <CheckCircle2 className={`w-5 h-5 shrink-0 ${theme.incomeText}`} />
              )}
              <h2 className="font-display font-bold text-base">Factures pendents de pagar</h2>
            </div>
            <span
              className={`font-display font-bold num-tabular shrink-0 ${
                stats.facturesPendentsTotal > 0 ? theme.expenseText : theme.muted
              }`}
            >
              {formatNegEUR(stats.facturesPendentsTotal)}
            </span>
          </div>

          {stats.facturesList.length === 0 ? (
            <div className={`flex-1 min-h-[140px] rounded-xl border p-6 flex flex-col items-center justify-center text-center gap-2 ${theme.subCard}`}>
              <CheckCircle2 className={`w-6 h-6 ${theme.incomeText}`} />
              <div className="font-semibold text-sm">Tot pagat al dia</div>
              <p className={`text-xs max-w-xs ${theme.muted}`}>
                No hi ha cap factura de proveïdors pendent de transferència.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.facturesList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectMovement(item)}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition ${theme.subCard} hover:border-rose-500/45`}
                >
                  <div className="min-w-0">
                    <div className={`text-[11px] font-semibold ${theme.roseText}`}>{item.category}</div>
                    <div className="font-semibold text-sm truncate mt-0.5">{item.concept}</div>
                    <div className={`text-xs truncate ${theme.muted}`}>
                      {formatDateShort(item.date)} · {item.act}
                    </div>
                  </div>
                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={`font-display font-bold text-base num-tabular ${theme.expenseText}`}>
                      {formatNegEUR(item.amount)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectMovement(item)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${theme.secondaryBtn}`}
                      >
                        Veure
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkPaid(item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${theme.whatsappBtn}`}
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
