import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Calculator,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  Landmark,
  RefreshCw,
  Share2,
  Smartphone,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type {
  ActWithTotals,
  MonthlyPoint,
  Movement,
  MovementFilters,
  TabId,
  ThemeClasses,
  TreasuryStats,
} from '../../types/treasury';
import {
  formatDateShort,
  formatEUR,
  formatNegEUR,
  formatPosEUR,
  formatSignedEUR,
} from '../../utils/formatters';
import { AnimatedAmount } from '../ui/AnimatedAmount';
import { MiniSparkline } from '../ui/MiniSparkline';
import { SpotlightCard } from '../ui/SpotlightCard';

interface PortadaViewProps {
  darkMode: boolean;
  theme: ThemeClasses;
  selectedYear: string;
  stats: TreasuryStats;
  actsWithTotals: ActWithTotals[];
  sparklineSeries: MonthlyPoint[];
  liquidityRatio: { cashPct: number; bankPct: number };
  copiedId: string;
  onSelectTab: (tab: TabId) => void;
  onOpenBarClose: () => void;
  onOpenInstall: () => void;
  onOpenMovementsBreakdown: (preset: Partial<MovementFilters> & { query?: string }) => void;
  onSelectMovement: (mov: Movement) => void;
  onMarkReturned: (mov: Movement) => void;
  onMarkPaid: (mov: Movement) => void;
  onShareWhatsApp: () => void;
  onCopySummary: () => void;
}

export const PortadaView: React.FC<PortadaViewProps> = ({
  darkMode,
  theme,
  selectedYear,
  stats,
  actsWithTotals,
  sparklineSeries,
  liquidityRatio,
  copiedId,
  onSelectTab,
  onOpenBarClose,
  onOpenInstall,
  onOpenMovementsBreakdown,
  onSelectMovement,
  onMarkReturned,
  onMarkPaid,
  onShareWhatsApp,
  onCopySummary,
}) => {
  const incomeSpark = sparklineSeries.map((p) => p.Ingressos);
  const expenseSpark = sparklineSeries.map((p) => p.Despeses);

  const amountTone = (val: number, positiveClass: string, negativeClass: string) =>
    val === 0 ? theme.muted : val > 0 ? positiveClass : negativeClass;

  return (
    <div className="space-y-6">
      {/* HERO COCKPIT EJECUTIVO COMPACTO (Obsidian Precision: specular + spotlight + xifres animades) */}
      <SpotlightCard
        as="section"
        darkMode={darkMode}
        specular
        className={`rounded-3xl border p-5 sm:p-7 animate-stagger ${theme.heroSurface}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
          {/* Columna Esquerra: Saldo protagonista + Liquiditat + Accions */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${theme.muted}`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Tresoreria en directe
              </span>
              <span className={theme.muted}>·</span>
              <span className={theme.muted}>
                Exercici <strong className="text-current font-semibold">{selectedYear}</strong>
              </span>
              <span className={theme.muted}>·</span>
              <span className={`num-tabular ${theme.muted}`}>{stats.count} moviments</span>
            </div>

            <div>
              <div className={`text-[11px] uppercase tracking-[0.11em] font-semibold ${theme.muted}`}>
                Saldo net disponible
              </div>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mt-1.5">
                <h1
                  className={`font-display text-4xl sm:text-5xl font-extrabold num-tabular leading-none ${
                    stats.saldo < 0 ? theme.expenseText : ''
                  }`}
                >
                  <AnimatedAmount
                    value={stats.saldo}
                    formatter={formatEUR}
                    splitDecimals
                    metallic={darkMode && stats.saldo >= 0}
                  />
                </h1>
                <button
                  type="button"
                  onClick={() => onOpenMovementsBreakdown({})}
                  className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer ${theme.accentText}`}
                >
                  <span>Desglossament complet</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Barra de liquiditat Efectiu vs Banc */}
            <div className="space-y-2 max-w-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Banknote className={`w-3.5 h-3.5 ${theme.accentText}`} />
                  <span className={theme.muted}>Efectiu ({liquidityRatio.cashPct}%)</span>
                  <span className="num-tabular font-bold">{formatEUR(stats.efectiu)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Landmark className={`w-3.5 h-3.5 ${theme.skyText}`} />
                  <span className={theme.muted}>Banc ({liquidityRatio.bankPct}%)</span>
                  <span className={`num-tabular font-bold ${stats.banc === 0 ? theme.muted : theme.skyText}`}>
                    {formatEUR(stats.banc)}
                  </span>
                </span>
              </div>
              <div
                className={`w-full h-1.5 rounded-full overflow-hidden flex gap-0.5 ${
                  darkMode ? 'bg-white/[0.08]' : 'bg-[#DCE3D8]'
                }`}
              >
                <div
                  className="h-full bg-[#EAB308] rounded-l-full transition-all duration-300"
                  style={{ width: `${liquidityRatio.cashPct}%` }}
                />
                <div
                  className="h-full bg-sky-500 rounded-r-full transition-all duration-300"
                  style={{ width: `${liquidityRatio.bankPct}%` }}
                />
              </div>
            </div>

            {/* Accions disciplinades: 1 primària + 1 secundària + enllaç discret */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onSelectTab('control')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer ${theme.primaryBtn}`}
              >
                <Compass className="w-4 h-4" />
                <span>Centre de control</span>
              </button>
              <button
                type="button"
                onClick={onOpenBarClose}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer ${theme.secondaryBtn}`}
              >
                <Calculator className={`w-4 h-4 ${theme.accentText}`} />
                <span>Arqueig de barra</span>
              </button>
              <button
                type="button"
                onClick={onOpenInstall}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${theme.muted} hover:text-current ${theme.subtleHover}`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>App mòbil</span>
              </button>
            </div>
          </div>

          {/* Columna Dreta: Ingressos i Despeses amb sparklines nets */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenMovementsBreakdown({ type: 'ingres' })}
              className={`text-left rounded-2xl border p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${theme.heroSubCard} ${theme.cardHover}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${theme.muted}`}>Ingressos</span>
                <TrendingUp className={`w-4 h-4 ${theme.incomeText}`} />
              </div>
              <div
                className={`font-display text-lg sm:text-xl font-bold num-tabular mt-1.5 ${
                  stats.ingressos === 0 ? theme.muted : theme.incomeText
                }`}
              >
                <AnimatedAmount value={stats.ingressos} formatter={formatPosEUR} splitDecimals />
              </div>
              <div className="mt-2.5">
                <MiniSparkline values={incomeSpark} strokeColor={darkMode ? '#34d399' : '#059669'} />
              </div>
              <div className={`text-[11px] font-medium mt-1.5 inline-flex items-center gap-1 ${theme.muted}`}>
                <span>Veure apunts</span>
                <ArrowUpRight className="w-3 h-3" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenMovementsBreakdown({ type: 'despesa' })}
              className={`text-left rounded-2xl border p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${theme.heroSubCard} ${theme.cardHover}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${theme.muted}`}>Despeses</span>
                <TrendingDown className={`w-4 h-4 ${theme.expenseText}`} />
              </div>
              <div
                className={`font-display text-lg sm:text-xl font-bold num-tabular mt-1.5 ${
                  stats.despeses === 0 ? theme.muted : theme.expenseText
                }`}
              >
                <AnimatedAmount value={stats.despeses} formatter={formatNegEUR} splitDecimals />
              </div>
              <div className="mt-2.5">
                <MiniSparkline values={expenseSpark} strokeColor={darkMode ? '#fb7185' : '#e11d48'} />
              </div>
              <div className={`text-[11px] font-medium mt-1.5 inline-flex items-center gap-1 ${theme.muted}`}>
                <span>Veure apunts</span>
                <ArrowUpRight className="w-3 h-3" />
              </div>
            </button>
          </div>
        </div>
      </SpotlightCard>

      {/* RADAR D'ATENCIÓ IMMEDIATA */}
      <section
        style={{ '--stagger-delay': '60ms' } as React.CSSProperties}
        className={`rounded-2xl border p-4 sm:p-6 space-y-4 animate-stagger ${theme.card}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.subCard}`}>
              <Zap className={`w-4 h-4 ${theme.accentText}`} />
            </div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg leading-tight">
                Radar d’atenció immediata
              </h2>
              <p className={`text-xs ${theme.muted}`}>
                Retorns a membres i factures pendents ({selectedYear})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold num-tabular ${theme.subCard} ${
                stats.retornsPendentsTotal > 0 ? theme.amberText : theme.muted
              }`}
            >
              Retorns: {formatNegEUR(stats.retornsPendentsTotal)}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold num-tabular ${theme.subCard} ${
                stats.facturesPendentsTotal > 0 ? theme.expenseText : theme.muted
              }`}
            >
              Per pagar: {formatNegEUR(stats.facturesPendentsTotal)}
            </span>
            <button
              type="button"
              onClick={onShareWhatsApp}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition cursor-pointer ${theme.whatsappBtn}`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onCopySummary}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
            >
              {copiedId === 'radar' ? (
                <Check className={`w-3.5 h-3.5 ${theme.incomeText}`} />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copiar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stats.retornsList.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectMovement(item)}
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${theme.subCard} hover:border-amber-500/45`}
            >
              <div className="min-w-0">
                <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${theme.amberText}`}>
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  <span className="truncate">Retorn pendent a {item.member}</span>
                </div>
                <div className="font-display font-bold text-base truncate mt-0.5">{item.concept}</div>
                <div className={`text-xs mt-0.5 truncate ${theme.muted}`}>
                  {formatDateShort(item.date)} · {item.act}
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className={`font-display font-bold text-lg num-tabular ${theme.expenseText}`}>
                  {formatNegEUR(item.amount)}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMovement(item);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${theme.secondaryBtn}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Veure</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkReturned(item);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${theme.warningBtn}`}
                  >
                    Marcar retornat
                  </button>
                </div>
              </div>
            </div>
          ))}

          {stats.facturesList.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectMovement(item)}
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${theme.subCard} hover:border-rose-500/45`}
            >
              <div className="min-w-0">
                <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${theme.roseText}`}>
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span className="truncate">Factura pendent de pagar</span>
                </div>
                <div className="font-display font-bold text-base truncate mt-0.5">{item.concept}</div>
                <div className={`text-xs mt-0.5 truncate ${theme.muted}`}>
                  {formatDateShort(item.date)} · {item.act}
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className={`font-display font-bold text-lg num-tabular ${theme.expenseText}`}>
                  {formatNegEUR(item.amount)}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMovement(item);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${theme.secondaryBtn}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Veure</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkPaid(item);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${theme.whatsappBtn}`}
                  >
                    Marcar pagat
                  </button>
                </div>
              </div>
            </div>
          ))}

          {stats.retornsList.length === 0 && stats.facturesList.length === 0 && (
            <div className="md:col-span-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-5 flex items-center justify-center gap-2.5 text-center">
              <CheckCircle2 className={`w-5 h-5 shrink-0 ${theme.incomeText}`} />
              <div className={`font-semibold text-sm ${theme.emeraldText}`}>
                Tot al dia: cap retorn ni factura pendent.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ACTES RECENTS */}
      <section
        style={{ '--stagger-delay': '120ms' } as React.CSSProperties}
        className="space-y-3 animate-stagger"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base">Actes i projectes recents</h2>
          <button
            type="button"
            onClick={() => onSelectTab('actes')}
            className={`text-xs font-semibold hover:underline cursor-pointer ${theme.accentText}`}
          >
            Veure tots ({actsWithTotals.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {actsWithTotals.slice(0, 3).map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onOpenMovementsBreakdown({ act: act.name })}
              className={`text-left rounded-2xl border p-4 sm:p-5 transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAB308] ${theme.card} ${theme.cardHover}`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`text-[11px] font-semibold num-tabular ${theme.muted}`}>
                  {formatDateShort(act.date)}
                </span>
                <span
                  className={`font-display font-bold text-sm num-tabular ${amountTone(
                    act.balanc,
                    theme.incomeText,
                    theme.expenseText
                  )}`}
                >
                  {act.balanc === 0 ? formatEUR(0) : formatSignedEUR(act.balanc)}
                </span>
              </div>
              <h3 className="font-display font-bold text-base truncate">{act.name}</h3>
              <p className={`text-xs mt-1 line-clamp-2 min-h-[2rem] ${theme.muted}`}>
                {act.description || 'Sense descripció addicional'}
              </p>
              <div className={`grid grid-cols-2 gap-2 mt-4 pt-3 border-t text-xs ${theme.divider}`}>
                <div className="min-w-0">
                  <div className={`text-[11px] ${theme.muted}`}>Ingressos</div>
                  <div
                    className={`font-semibold num-tabular truncate mt-0.5 ${
                      act.ingressos === 0 ? theme.muted : theme.incomeText
                    }`}
                  >
                    {formatPosEUR(act.ingressos)}
                  </div>
                </div>
                <div className="text-right min-w-0">
                  <div className={`text-[11px] ${theme.muted}`}>Despeses</div>
                  <div
                    className={`font-semibold num-tabular truncate mt-0.5 ${
                      act.despeses === 0 ? theme.muted : theme.expenseText
                    }`}
                  >
                    {formatNegEUR(act.despeses)}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
