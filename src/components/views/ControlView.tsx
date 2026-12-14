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
  CashflowPoint,
  CategoryBreakdownItem,
  KpiBreakdownKey,
  MonthlyPoint,
  MovementFilters,
  ThemeClasses,
  TreasuryStats,
  YearComparison,
} from '../../types/treasury';
import { formatEUR, formatNegEUR, formatPosEUR } from '../../utils/formatters';
import { CashflowChart } from '../charts/CashflowChart';
import { CategoryDonutChart } from '../charts/CategoryDonutChart';
import { MonthlyBarChart } from '../charts/MonthlyBarChart';
import { AnimatedAmount } from '../ui/AnimatedAmount';
import { MiniSparkline } from '../ui/MiniSparkline';
import { SpotlightCard } from '../ui/SpotlightCard';

interface ControlViewProps {
  darkMode: boolean;
  theme: ThemeClasses;
  selectedYear: string;
  stats: TreasuryStats;
  monthlySeries: MonthlyPoint[];
  cashflowSeries: CashflowPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  yearComparison: YearComparison | null;
  onOpenKpiBreakdown: (key: KpiBreakdownKey) => void;
  onOpenBarClose: () => void;
  onShareWhatsApp: () => void;
  onDrilldownMovements: (preset: Partial<MovementFilters>) => void;
}

const DeltaBadge: React.FC<{
  pct: number | null;
  prevYear?: string;
  invertGood?: boolean;
  theme: ThemeClasses;
}> = ({ pct, prevYear, invertGood = false, theme }) => {
  if (pct === null || !prevYear) return null;
  const isPositive = pct > 0;
  const isGood = invertGood ? !isPositive : isPositive;
  const tone = pct === 0 ? theme.muted : isGood ? theme.incomeText : theme.expenseText;
  return (
    <span className={`text-[10px] font-bold num-tabular ${tone}`}>
      {pct > 0 ? '+' : ''}
      {pct.toFixed(1).replace('.', ',')}% vs {prevYear}
    </span>
  );
};

const ControlView: React.FC<ControlViewProps> = ({
  darkMode,
  theme,
  selectedYear,
  stats,
  monthlySeries,
  cashflowSeries,
  categoryBreakdown,
  yearComparison,
  onOpenKpiBreakdown,
  onOpenBarClose,
  onShareWhatsApp,
  onDrilldownMovements,
}) => {
  const pendingTotal = stats.facturesPendentsTotal + stats.retornsPendentsTotal;
  const saldoSpark = cashflowSeries.map((p) => p.cumulative);
  const incomeSpark = monthlySeries.map((p) => p.Ingressos);
  const expenseSpark = monthlySeries.map((p) => p.Despeses);
  const liquiditySum = Math.max(0, stats.efectiu) + Math.max(0, stats.banc);
  const bankSharePct = liquiditySum > 0 ? Math.round((Math.max(0, stats.banc) / liquiditySum) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Centre de control econòmic</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Prem qualsevol indicador o gràfic per filtrar els moviments ({selectedYear})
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

      {/* KPIs amb Obsidian Spotlight, xifres bancàries, sparklines i comparativa interanual */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <SpotlightCard
          as="button"
          darkMode={darkMode}
          specular
          onClick={() => onOpenKpiBreakdown('saldo')}
          className={`col-span-2 xl:col-span-1 text-left rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition duration-150 cursor-pointer animate-stagger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAB308] ${
            darkMode
              ? 'bg-[#141D17] border-[#EAB308]/35 hover:border-[#EAB308]/60'
              : 'bg-white border-[#163020]/25 hover:border-[#163020]/50 shadow-[0_2px_12px_-4px_rgba(22,48,32,0.12)]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] uppercase tracking-[0.09em] font-semibold ${theme.muted}`}>
                Saldo net caixa
              </span>
              <Wallet className={`w-4 h-4 ${theme.accentText}`} />
            </div>
            <div
              className={`font-display text-2xl sm:text-3xl font-extrabold num-tabular mt-2 ${
                stats.saldo < 0 ? theme.expenseText : ''
              }`}
            >
              <AnimatedAmount
                value={stats.saldo}
                formatter={formatEUR}
                splitDecimals
                metallic={darkMode && stats.saldo >= 0}
              />
            </div>
            <div className={`text-[11px] mt-1 num-tabular ${theme.muted}`}>
              Efectiu {formatEUR(stats.efectiu)} · Banc {formatEUR(stats.banc)}
            </div>
          </div>
          <div className="mt-2.5">
            <MiniSparkline
              values={saldoSpark}
              strokeColor={darkMode ? '#EAB308' : '#163020'}
              heightClass="h-6"
            />
          </div>
          <div className="flex items-center justify-between gap-2 mt-2">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${theme.accentText}`}>
              <span>Veure desglòs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
            <DeltaBadge
              pct={yearComparison?.saldoDeltaPct ?? null}
              prevYear={yearComparison?.prevYear}
              theme={theme}
            />
          </div>
        </SpotlightCard>

        <SpotlightCard
          as="button"
          darkMode={darkMode}
          onClick={() => onOpenKpiBreakdown('ingressos')}
          style={{ '--stagger-delay': '40ms' } as React.CSSProperties}
          className={`text-left rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition duration-150 cursor-pointer animate-stagger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${theme.card} ${theme.cardHover}`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] uppercase tracking-[0.09em] font-semibold ${theme.muted}`}>
                Ingressos
              </span>
              <TrendingUp className={`w-4 h-4 ${theme.incomeText}`} />
            </div>
            <div
              className={`font-display text-xl sm:text-2xl font-bold num-tabular mt-2 ${
                stats.ingressos === 0 ? theme.muted : theme.incomeText
              }`}
            >
              <AnimatedAmount value={stats.ingressos} formatter={formatPosEUR} splitDecimals />
            </div>
            <div className={`text-[11px] mt-1 line-clamp-1 ${theme.muted}`}>
              Barres, actuacions i subvencions
            </div>
          </div>
          <div className="mt-2.5">
            <MiniSparkline
              values={incomeSpark}
              strokeColor={darkMode ? '#34d399' : '#059669'}
              heightClass="h-6"
            />
          </div>
          <div className="flex items-center justify-between gap-2 mt-2">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${theme.muted}`}>
              <span>Desglòs</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
            <DeltaBadge
              pct={yearComparison?.ingressosDeltaPct ?? null}
              prevYear={yearComparison?.prevYear}
              theme={theme}
            />
          </div>
        </SpotlightCard>

        <SpotlightCard
          as="button"
          darkMode={darkMode}
          onClick={() => onOpenKpiBreakdown('despeses')}
          style={{ '--stagger-delay': '80ms' } as React.CSSProperties}
          className={`text-left rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition duration-150 cursor-pointer animate-stagger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${theme.card} ${theme.cardHover}`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] uppercase tracking-[0.09em] font-semibold ${theme.muted}`}>
                Despeses
              </span>
              <TrendingDown className={`w-4 h-4 ${theme.expenseText}`} />
            </div>
            <div
              className={`font-display text-xl sm:text-2xl font-bold num-tabular mt-2 ${
                stats.despeses === 0 ? theme.muted : theme.expenseText
              }`}
            >
              <AnimatedAmount value={stats.despeses} formatter={formatNegEUR} splitDecimals />
            </div>
            <div className={`text-[11px] mt-1 line-clamp-1 ${theme.muted}`}>
              Pendents:{' '}
              <span className={stats.facturesPendentsTotal > 0 ? `font-semibold ${theme.expenseText}` : ''}>
                {formatNegEUR(stats.facturesPendentsTotal)}
              </span>
            </div>
          </div>
          <div className="mt-2.5">
            <MiniSparkline
              values={expenseSpark}
              strokeColor={darkMode ? '#fb7185' : '#e11d48'}
              heightClass="h-6"
            />
          </div>
          <div className="flex items-center justify-between gap-2 mt-2">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${theme.muted}`}>
              <span>Desglòs</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
            <DeltaBadge
              pct={yearComparison?.despesesDeltaPct ?? null}
              prevYear={yearComparison?.prevYear}
              invertGood
              theme={theme}
            />
          </div>
        </SpotlightCard>

        <SpotlightCard
          as="button"
          darkMode={darkMode}
          onClick={() => onOpenKpiBreakdown('banc')}
          style={{ '--stagger-delay': '120ms' } as React.CSSProperties}
          className={`col-span-2 xl:col-span-1 text-left rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition duration-150 cursor-pointer animate-stagger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${theme.card} ${theme.cardHover}`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] uppercase tracking-[0.09em] font-semibold ${theme.muted}`}>
                Compte bancari avui
              </span>
              <ShieldCheck className={`w-4 h-4 ${theme.skyText}`} />
            </div>
            <div
              className={`font-display text-xl sm:text-2xl font-bold num-tabular mt-2 ${
                stats.banc === 0 ? theme.muted : stats.banc < 0 ? theme.expenseText : theme.skyText
              }`}
            >
              <AnimatedAmount value={stats.banc} formatter={formatEUR} splitDecimals />
            </div>
            <div className={`text-[11px] mt-1 line-clamp-1 ${theme.muted}`}>
              Abans de liquidar{' '}
              <span className={pendingTotal > 0 ? `font-semibold ${theme.expenseText}` : ''}>
                {formatNegEUR(pendingTotal)}
              </span>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className={`flex items-center justify-between text-[10px] font-semibold num-tabular ${theme.muted}`}>
              <span>Pes bancari</span>
              <span>{bankSharePct}%</span>
            </div>
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${darkMode ? 'bg-white/[0.08]' : 'bg-[#E2E7DF]'}`}>
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${bankSharePct}%` }}
              />
            </div>
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-2 ${theme.muted}`}>
            <span>Desglòs</span>
            <ArrowUpRight className="w-3 h-3" />
          </div>
        </SpotlightCard>
      </div>

      {/* Gràfics SVG interactius amb cross-filtering */}
      <div
        style={{ '--stagger-delay': '140ms' } as React.CSSProperties}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-stagger"
      >
        <div className={`lg:col-span-7 rounded-2xl border p-4 sm:p-5 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display font-bold text-base">Evolució mensual</h2>
              <p className={`text-xs ${theme.muted}`}>
                Prem un mes per filtrar els seus apunts ({selectedYear})
              </p>
            </div>
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${theme.subCard} ${theme.muted}`}>
              {selectedYear}
            </span>
          </div>
          <MonthlyBarChart
            data={monthlySeries}
            darkMode={darkMode}
            theme={theme}
            onSelectMonth={(month) => onDrilldownMovements({ month })}
          />
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between ${theme.card}`}>
          <div className="mb-2">
            <h2 className="font-display font-bold text-base">Despeses per categoria</h2>
            <p className={`text-xs ${theme.muted}`}>Prem una categoria per veure’n els apunts</p>
          </div>
          <CategoryDonutChart
            data={categoryBreakdown}
            totalDespeses={stats.despeses}
            darkMode={darkMode}
            theme={theme}
            onSelectCategory={(category) => onDrilldownMovements({ type: 'despesa', category })}
          />
        </div>
      </div>

      {/* Corba de Flux de Caixa Acumulat + Projecció post-pendents */}
      <div
        style={{ '--stagger-delay': '180ms' } as React.CSSProperties}
        className={`rounded-2xl border p-4 sm:p-5 animate-stagger ${theme.card}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display font-bold text-base">Flux de caixa acumulat</h2>
            <p className={`text-xs ${theme.muted}`}>
              Evolució del saldo acumulat al llarg de l’exercici {selectedYear} i projecció de liquiditat
            </p>
          </div>
          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${theme.subCard} ${theme.accentText}`}>
            Cashflow · {selectedYear}
          </span>
        </div>
        <CashflowChart
          data={cashflowSeries}
          pendingTotal={pendingTotal}
          darkMode={darkMode}
          theme={theme}
          onSelectMonth={(month) => onDrilldownMovements({ month })}
        />
      </div>
    </div>
  );
};

export default ControlView;
