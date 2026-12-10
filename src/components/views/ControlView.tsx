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
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS } from '../../constants/treasury';
import type {
  CategoryBreakdownItem,
  KpiBreakdownKey,
  MonthlyPoint,
  ThemeClasses,
  TreasuryStats,
} from '../../types/treasury';
import { formatEUR, formatNegEUR, formatPosEUR } from '../../utils/formatters';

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
  const tooltipStyle = {
    backgroundColor: darkMode ? 'rgba(10, 21, 8, 0.94)' : 'rgba(255, 255, 255, 0.98)',
    borderColor: darkMode ? 'rgba(250, 204, 21, 0.35)' : 'rgba(180, 83, 9, 0.35)',
    borderRadius: '14px',
    color: darkMode ? '#ffffff' : '#14200f',
    boxShadow: '0 12px 30px rgba(0,0,0,0.28)',
  };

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

      {/* Gràfics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-7 rounded-2xl border p-5 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-extrabold text-base">Evolució Mensual: Ingressos vs Despeses</h3>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${theme.pill}`}>
              Telemetria {selectedYear}
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} barGap={4}>
                <defs>
                  <linearGradient id="fintechBarIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.65} />
                  </linearGradient>
                  <linearGradient id="fintechBarOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.65} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? 'rgba(255,255,255,0.07)' : '#dce6d7'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke={darkMode ? 'rgba(255,255,255,0.55)' : '#4b5563'}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={darkMode ? 'rgba(255,255,255,0.55)' : '#4b5563'}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
                  formatter={(value, name) => {
                    const numVal = typeof value === 'number' || typeof value === 'string' ? value : 0;
                    const label = String(name ?? '');
                    return [
                      <span
                        key={label}
                        style={{
                          color: label === 'Despeses' ? (darkMode ? '#fb7185' : '#be123c') : darkMode ? '#34d399' : '#047857',
                          fontWeight: 800,
                        }}
                      >
                        {label === 'Despeses' ? formatNegEUR(numVal) : formatPosEUR(numVal)}
                      </span>,
                      label,
                    ];
                  }}
                  labelStyle={{
                    color: darkMode ? '#facc15' : '#92400e',
                    fontWeight: 800,
                    marginBottom: '4px',
                  }}
                  contentStyle={tooltipStyle}
                />
                <Legend />
                <Bar dataKey="Ingressos" fill="url(#fintechBarIn)" radius={[7, 7, 2, 2]} />
                <Bar dataKey="Despeses" fill="url(#fintechBarOut)" radius={[7, 7, 2, 2]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between ${theme.card}`}>
          <h3 className="font-display font-extrabold text-base mb-2">Distribució de Despeses per Categoria</h3>
          <div className="h-56 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="none"
                >
                  {categoryBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => {
                    const numVal = typeof value === 'number' || typeof value === 'string' ? value : 0;
                    return [
                      <span key="despesa" style={{ color: darkMode ? '#fb7185' : '#be123c', fontWeight: 800 }}>
                        {formatNegEUR(numVal)}
                      </span>,
                      'Despesa',
                    ];
                  }}
                  labelStyle={{ color: darkMode ? '#facc15' : '#92400e', fontWeight: 800 }}
                  contentStyle={tooltipStyle}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className={`text-[10px] font-extrabold uppercase tracking-widest ${theme.muted}`}>
                Despesa Total
              </span>
              <span className={`font-display font-black text-base sm:text-lg num-tabular mt-0.5 ${theme.expenseText}`}>
                {formatNegEUR(stats.despeses)}
              </span>
            </div>
          </div>

          <div className={`grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t text-xs ${theme.divider}`}>
            {categoryBreakdown.slice(0, 6).map((cat, idx) => (
              <div key={cat.name} className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="truncate font-semibold">{cat.name}</span>
                </div>
                <span className={`font-bold num-tabular shrink-0 ${theme.expenseText}`}>
                  {formatNegEUR(cat.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlView;
