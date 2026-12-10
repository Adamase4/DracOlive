import React from 'react';
import {
  ArrowUpRight,
  Calculator,
  Share2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  CategoryBreakdownItem,
  KpiBreakdownKey,
  MonthlyPoint,
  ThemeClasses,
  TreasuryStats,
} from '../../types/treasury';
import { formatEUR, formatNegEUR, formatPosEUR } from '../../utils/formatters';
import { CategoryDonutChart } from '../charts/CategoryDonutChart';
import { MonthlyBarChart } from '../charts/MonthlyBarChart';

interface ControlViewProps {
  darkMode: boolean;
  theme: ThemeClasses;
  selectedYear: string;
  stats: TreasuryStats;
  monthlySeries: MonthlyPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  onOpenKpiBreakdown: (key: KpiBreakdownKey) => void;
  onOpenBarClose: () => void;
  onShareWhatsApp: () => void;
}

const ControlView: React.FC<ControlViewProps> = ({
  darkMode,
  theme,
  selectedYear,
  stats,
  monthlySeries,
  categoryBreakdown,
  onOpenKpiBreakdown,
  onOpenBarClose,
  onShareWhatsApp,
}) => {
  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black">Centre de Control Econòmic</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Prem qualsevol caixa KPI per obrir el desglòs detallat en 1 clic ({selectedYear})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBarClose}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
          >
            <Calculator className="w-4 h-4 text-yellow-500" />
            <span>Arqueig Barra</span>
          </button>
          <button
            type="button"
            onClick={onShareWhatsApp}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs shadow-sm transition cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartir balanç WhatsApp</span>
          </button>
        </div>
      </div>

      {/* 4 Targetes KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('saldo')}
          className={`text-left rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${theme.card} ${theme.cardHover}`}
        >
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-yellow-400/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${theme.muted}`}>Saldo Net Caixa</span>
            <Wallet className="w-4 h-4 text-yellow-500" />
          </div>
          <div
            className={`font-display text-2xl font-black num-tabular mt-2 ${
              stats.saldo < 0 ? theme.expenseText : theme.accentText
            }`}
          >
            {formatEUR(stats.saldo)}
          </div>
          <div className={`text-[11px] mt-1 num-tabular ${theme.muted}`}>
            Efectiu: {formatEUR(stats.efectiu)} · Banc: {formatEUR(stats.banc)}
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.accentText}`}>
            <span>Veure desglòs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('ingressos')}
          className={`text-left rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${theme.card} ${theme.cardHover}`}
        >
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-emerald-400/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${theme.muted}`}>Ingressos Totals</span>
            <TrendingUp className={`w-4 h-4 ${theme.incomeText}`} />
          </div>
          <div className={`font-display text-2xl font-black num-tabular mt-2 ${theme.incomeText}`}>
            {formatPosEUR(stats.ingressos)}
          </div>
          <div className={`text-[11px] mt-1 ${theme.muted}`}>Barres, actuacions i subvencions</div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.incomeText}`}>
            <span>Veure desglòs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('despeses')}
          className={`text-left rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${theme.card} ${theme.cardHover}`}
        >
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-rose-400/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${theme.muted}`}>Despeses Totals</span>
            <TrendingDown className={`w-4 h-4 ${theme.expenseText}`} />
          </div>
          <div className={`font-display text-2xl font-black num-tabular mt-2 ${theme.expenseText}`}>
            {formatNegEUR(stats.despeses)}
          </div>
          <div className={`text-[11px] mt-1 ${theme.muted}`}>
            Inclou <span className={`font-bold ${theme.expenseText}`}>{formatNegEUR(stats.facturesPendentsTotal)}</span> pendents
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.expenseText}`}>
            <span>Veure desglòs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('banc')}
          className={`text-left rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${theme.card} ${theme.cardHover}`}
        >
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-sky-400/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${theme.muted}`}>Compte Bancari Real Avui</span>
            <ShieldCheck className={`w-4 h-4 ${theme.skyText}`} />
          </div>
          <div
            className={`font-display text-2xl font-black num-tabular mt-2 ${
              stats.banc < 0 ? theme.expenseText : theme.skyText
            }`}
          >
            {formatEUR(stats.banc)}
          </div>
          <div className={`text-[11px] mt-1 ${theme.muted}`}>
            Abans de liquidar{' '}
            <span className={`font-bold ${theme.expenseText}`}>
              {formatNegEUR(stats.facturesPendentsTotal + stats.retornsPendentsTotal)}
            </span>{' '}
            pendents
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.skyText}`}>
            <span>Veure desglòs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </button>
      </div>

      {/* Gràfics SVG interactius natius */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-7 rounded-2xl border p-5 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-extrabold text-base">Evolució Mensual: Ingressos vs Despeses</h3>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${theme.pill}`}>
              Telemetria {selectedYear}
            </span>
          </div>
          <MonthlyBarChart data={monthlySeries} darkMode={darkMode} theme={theme} />
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between ${theme.card}`}>
          <h3 className="font-display font-extrabold text-base mb-2">Distribució de Despeses per Categoria</h3>
          <CategoryDonutChart
            data={categoryBreakdown}
            totalDespeses={stats.despeses}
            darkMode={darkMode}
            theme={theme}
          />
        </div>
      </div>
    </div>
  );
};

export default ControlView;
