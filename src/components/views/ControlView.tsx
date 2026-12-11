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
  const pendingTotal = stats.facturesPendentsTotal + stats.retornsPendentsTotal;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Centre de control econòmic</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Prem qualsevol indicador per obrir el desglòs comptable ({selectedYear})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBarClose}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
          >
            <Calculator className={`w-4 h-4 ${theme.accentText}`} />
            <span>Arqueig barra</span>
          </button>
          <button
            type="button"
            onClick={onShareWhatsApp}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${theme.whatsappBtn}`}
          >
            <Share2 className="w-4 h-4" />
            <span>Compartir WhatsApp</span>
          </button>
        </div>
      </div>

      {/* KPIs amb jerarquia real: 2×2 compacte en mòbil, Saldo destacat en escriptori */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('saldo')}
          className={`col-span-2 xl:col-span-1 text-left rounded-2xl border p-4 sm:p-5 transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAB308] ${
            darkMode
              ? 'bg-[#141D17] border-[#EAB308]/35 hover:border-[#EAB308]/60'
              : 'bg-white border-[#163020]/25 hover:border-[#163020]/50 shadow-[0_2px_12px_-4px_rgba(22,48,32,0.12)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${theme.muted}`}>Saldo net caixa</span>
            <Wallet className={`w-4 h-4 ${theme.accentText}`} />
          </div>
          <div
            className={`font-display text-2xl sm:text-3xl font-extrabold num-tabular mt-2 ${
              stats.saldo < 0 ? theme.expenseText : ''
            }`}
          >
            {formatEUR(stats.saldo)}
          </div>
          <div className={`text-[11px] mt-1.5 num-tabular ${theme.muted}`}>
            Efectiu {formatEUR(stats.efectiu)} · Banc {formatEUR(stats.banc)}
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-3 ${theme.accentText}`}>
            <span>Veure desglòs</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('ingressos')}
          className={`text-left rounded-2xl border p-4 sm:p-5 transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${theme.card} ${theme.cardHover}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${theme.muted}`}>Ingressos</span>
            <TrendingUp className={`w-4 h-4 ${theme.incomeText}`} />
          </div>
          <div
            className={`font-display text-xl sm:text-2xl font-bold num-tabular mt-2 ${
              stats.ingressos === 0 ? theme.muted : theme.incomeText
            }`}
          >
            {formatPosEUR(stats.ingressos)}
          </div>
          <div className={`text-[11px] mt-1.5 line-clamp-1 ${theme.muted}`}>
            Barres, actuacions i subvencions
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-3 ${theme.muted}`}>
            <span>Desglòs</span>
            <ArrowUpRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('despeses')}
          className={`text-left rounded-2xl border p-4 sm:p-5 transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${theme.card} ${theme.cardHover}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${theme.muted}`}>Despeses</span>
            <TrendingDown className={`w-4 h-4 ${theme.expenseText}`} />
          </div>
          <div
            className={`font-display text-xl sm:text-2xl font-bold num-tabular mt-2 ${
              stats.despeses === 0 ? theme.muted : theme.expenseText
            }`}
          >
            {formatNegEUR(stats.despeses)}
          </div>
          <div className={`text-[11px] mt-1.5 line-clamp-1 ${theme.muted}`}>
            Pendents:{' '}
            <span className={stats.facturesPendentsTotal > 0 ? `font-semibold ${theme.expenseText}` : ''}>
              {formatNegEUR(stats.facturesPendentsTotal)}
            </span>
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-3 ${theme.muted}`}>
            <span>Desglòs</span>
            <ArrowUpRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenKpiBreakdown('banc')}
          className={`col-span-2 xl:col-span-1 text-left rounded-2xl border p-4 sm:p-5 transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${theme.card} ${theme.cardHover}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${theme.muted}`}>Compte bancari avui</span>
            <ShieldCheck className={`w-4 h-4 ${theme.skyText}`} />
          </div>
          <div
            className={`font-display text-xl sm:text-2xl font-bold num-tabular mt-2 ${
              stats.banc === 0 ? theme.muted : stats.banc < 0 ? theme.expenseText : theme.skyText
            }`}
          >
            {formatEUR(stats.banc)}
          </div>
          <div className={`text-[11px] mt-1.5 line-clamp-1 ${theme.muted}`}>
            Abans de liquidar{' '}
            <span className={pendingTotal > 0 ? `font-semibold ${theme.expenseText}` : ''}>
              {formatNegEUR(pendingTotal)}
            </span>
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-3 ${theme.muted}`}>
            <span>Desglòs</span>
            <ArrowUpRight className="w-3 h-3" />
          </div>
        </button>
      </div>

      {/* Gràfics SVG interactius natius */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-7 rounded-2xl border p-4 sm:p-5 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display font-bold text-base">Evolució mensual</h2>
              <p className={`text-xs ${theme.muted}`}>Ingressos vs despeses ({selectedYear})</p>
            </div>
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${theme.subCard} ${theme.muted}`}>
              {selectedYear}
            </span>
          </div>
          <MonthlyBarChart data={monthlySeries} darkMode={darkMode} theme={theme} />
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between ${theme.card}`}>
          <div className="mb-2">
            <h2 className="font-display font-bold text-base">Despeses per categoria</h2>
            <p className={`text-xs ${theme.muted}`}>Passa el cursor o toca una categoria</p>
          </div>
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
