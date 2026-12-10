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
  Flame,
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
import { DracEmblem } from '../ui/DracEmblem';
import { MiniSparkline } from '../ui/MiniSparkline';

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

  return (
    <div className="space-y-6 animate-view-enter">
      {/* HERO BENTO COCKPIT */}
      <section className="rounded-3xl border border-white/[0.12] bg-gradient-to-br from-[#162b11]/95 via-[#0f1f0c]/95 to-[#091207]/95 md:backdrop-blur-2xl p-5 sm:p-8 lg:p-10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),0_28px_60px_-15px_rgba(0,0,0,0.65)] relative overflow-hidden text-white">
        <div className="absolute -right-20 -top-24 w-80 h-80 rounded-full bg-yellow-400/[0.12] blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-24 w-72 h-72 rounded-full bg-emerald-400/[0.08] blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          {/* Columna Esquerra */}
          <div className="xl:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 text-[11px] font-extrabold tracking-wide uppercase">
                <Flame className="w-3.5 h-3.5" />
                TRESORERIA OFICIAL · EXERCICI {selectedYear}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {stats.count} moviments verificats
              </span>
            </div>

            <div className="flex items-start sm:items-center gap-4">
              <DracEmblem size="lg" />
              <div className="min-w-0">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
                  El Tresor del{' '}
                  <span className="bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-400 bg-clip-text text-transparent">
                    Drac
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-white/75 mt-1.5 max-w-xl leading-relaxed">
                  Gestió econòmica integral de la colla: control d’actes, barres, pirotècnia, subvencions i justificants en temps real.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectTab('control')}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-300 hover:from-yellow-300 hover:to-yellow-200 text-[#14200f] font-extrabold text-xs sm:text-sm shadow-[0_10px_28px_rgba(250,204,21,0.28)] border border-yellow-200/80 transition cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Centre de control</span>
              </button>
              <button
                type="button"
                onClick={onOpenBarClose}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                <span>Tancament de Barra</span>
              </button>
              <button
                type="button"
                onClick={onOpenInstall}
                className="inline-flex items-center gap-2 px-4 py-2.5 sm:py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-yellow-400" />
                <span>App Mòbil</span>
              </button>
            </div>
          </div>

          {/* Columna Dreta: Telemetria Financera */}
          <div className="xl:col-span-5">
            <div className="rounded-3xl border border-white/[0.14] bg-[#0a1508]/85 p-4 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),0_20px_40px_rgba(0,0,0,0.45)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-yellow-300/90 truncate">
                  CAIXA DEL TRESOR ({selectedYear.toUpperCase()})
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                  En directe
                </span>
              </div>

              <div>
                <div className="text-xs text-white/65 font-medium">Saldo net disponible</div>
                <div className="font-display text-3xl sm:text-4xl font-black bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-400 bg-clip-text text-transparent num-tabular mt-0.5">
                  {formatEUR(stats.saldo)}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMovementsBreakdown({})}
                  className="inline-flex items-center gap-1 text-xs font-bold text-white/75 hover:text-yellow-300 mt-1.5 transition cursor-pointer"
                >
                  <span>Inspeccionar desglossament complet</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Proporció Efectiu vs Banc */}
              <div className="pt-2.5 border-t border-white/10 space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2.5 flex items-center gap-2.5">
                    <Banknote className="w-4 h-4 text-yellow-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Efectiu ({liquidityRatio.cashPct}%)
                      </div>
                      <div className="font-display font-extrabold text-xs sm:text-sm text-white num-tabular truncate">
                        {formatEUR(stats.efectiu)}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2.5 flex items-center gap-2.5">
                    <Landmark className="w-4 h-4 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Banc ({liquidityRatio.bankPct}%)
                      </div>
                      <div className="font-display font-extrabold text-xs sm:text-sm text-sky-300 num-tabular truncate">
                        {formatEUR(stats.banc)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden flex gap-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-yellow-400 to-amber-300 rounded-l-full transition-all duration-500"
                    style={{ width: `${liquidityRatio.cashPct}%` }}
                  />
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 rounded-r-full transition-all duration-500"
                    style={{ width: `${liquidityRatio.bankPct}%` }}
                  />
                </div>
              </div>

              {/* Targetes Ingressos i Despeses amb Sparklines SVG lleugers */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onOpenMovementsBreakdown({ type: 'ingres' })}
                  className="text-left rounded-2xl border border-emerald-400/35 hover:border-emerald-300 bg-gradient-to-b from-emerald-500/15 to-emerald-500/[0.04] p-3.5 relative overflow-hidden cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-300">Ingressos</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="font-display text-base sm:text-lg font-black text-emerald-400 num-tabular mt-0.5">
                    {formatPosEUR(stats.ingressos)}
                  </div>
                  <div className="mt-1.5">
                    <MiniSparkline values={incomeSpark} strokeColor="#34d399" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenMovementsBreakdown({ type: 'despesa' })}
                  className="text-left rounded-2xl border border-rose-400/35 hover:border-rose-300 bg-gradient-to-b from-rose-500/15 to-rose-500/[0.04] p-3.5 relative overflow-hidden cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-rose-300">Despeses</span>
                    <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
                  </div>
                  <div className="font-display text-base sm:text-lg font-black text-rose-400 num-tabular mt-0.5">
                    {formatNegEUR(stats.despeses)}
                  </div>
                  <div className="mt-1.5">
                    <MiniSparkline values={expenseSpark} strokeColor="#fb7185" />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RADAR D'ATENCIÓ IMMEDIATA */}
      <section className={`rounded-3xl border p-4 sm:p-6 space-y-5 ${theme.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/30 text-amber-500 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-base sm:text-lg">
                Radar d’atenció immediata
              </h2>
              <p className={`text-xs ${theme.muted}`}>
                Prem qualsevol targeta o «Veure» per inspeccionar el moviment i el tiquet ({selectedYear})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1.5 rounded-full border text-xs font-extrabold num-tabular bg-rose-500/15 border-rose-500/35 ${theme.expenseText}`}
            >
              Retorns: {formatNegEUR(stats.retornsPendentsTotal)}
            </span>
            <span
              className={`px-3 py-1.5 rounded-full border text-xs font-extrabold num-tabular bg-rose-500/15 border-rose-500/35 ${theme.expenseText}`}
            >
              Per pagar: {formatNegEUR(stats.facturesPendentsTotal)}
            </span>
            <button
              type="button"
              onClick={onShareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#091107] text-xs font-extrabold shadow-sm transition cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Enviar WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onCopySummary}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition cursor-pointer ${theme.pill}`}
            >
              {copiedId === 'radar' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copiar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.retornsList.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectMovement(item)}
              className="rounded-2xl border border-amber-400/35 hover:border-amber-400 bg-gradient-to-r from-amber-500/12 via-amber-500/[0.04] to-transparent p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer hover:-translate-y-0.5"
            >
              <div className="min-w-0">
                <div className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${theme.amberText}`}>
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  <span className="truncate">PENDENT RETORNAR A {item.member?.toUpperCase()}</span>
                </div>
                <div className="font-display font-bold text-base truncate mt-0.5">{item.concept}</div>
                <div className={`text-xs mt-0.5 truncate ${theme.muted}`}>
                  {formatDateShort(item.date)} · {item.act}
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className={`font-display font-black text-lg num-tabular ${theme.expenseText}`}>
                  {formatNegEUR(item.amount)}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMovement(item);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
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
                    className="px-3 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs shadow-sm transition cursor-pointer"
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
              className="rounded-2xl border border-rose-400/35 hover:border-rose-400 bg-gradient-to-r from-rose-500/12 via-rose-500/[0.04] to-transparent p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer hover:-translate-y-0.5"
            >
              <div className="min-w-0">
                <div className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${theme.roseText}`}>
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span className="truncate">FACTURA / DESPESA PENDENT DE PAGAR</span>
                </div>
                <div className="font-display font-bold text-base truncate mt-0.5">{item.concept}</div>
                <div className={`text-xs mt-0.5 truncate ${theme.muted}`}>
                  {formatDateShort(item.date)} · {item.act}
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className={`font-display font-black text-lg num-tabular ${theme.expenseText}`}>
                  {formatNegEUR(item.amount)}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMovement(item);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-rose-400`}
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
                    className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#091107] font-extrabold text-xs shadow-sm transition cursor-pointer"
                  >
                    Marcar pagat
                  </button>
                </div>
              </div>
            </div>
          ))}

          {stats.retornsList.length === 0 && stats.facturesList.length === 0 && (
            <div className="md:col-span-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <div className={`font-display font-bold text-base ${theme.emeraldText}`}>
                Tot al dia! Cap retorn ni factura pendent.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ACTES DESTACATS A LA PORTADA */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-extrabold text-base">Actes i Projectes Recents</h3>
          <button
            type="button"
            onClick={() => onSelectTab('actes')}
            className={`text-xs font-bold hover:underline cursor-pointer ${theme.accentText}`}
          >
            Veure tots els actes ({actsWithTotals.length}) →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {actsWithTotals.slice(0, 3).map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onOpenMovementsBreakdown({ act: act.name })}
              className={`text-left rounded-2xl border p-5 transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${theme.card} ${theme.cardHover}`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${theme.accentBadge}`}>
                  {formatDateShort(act.date)}
                </span>
                <span
                  className={`font-display font-black text-sm num-tabular ${
                    act.balanc >= 0 ? theme.incomeText : theme.expenseText
                  }`}
                >
                  {formatSignedEUR(act.balanc)}
                </span>
              </div>
              <h4 className="font-display font-extrabold text-base truncate">{act.name}</h4>
              <p className={`text-xs mt-1 line-clamp-2 ${theme.muted}`}>{act.description}</p>
              <div className={`grid grid-cols-2 gap-2 mt-4 pt-3 border-t text-xs ${theme.divider}`}>
                <div className="min-w-0">
                  <span className={theme.muted}>Ingressos: </span>
                  <span className={`font-bold num-tabular ${theme.incomeText}`}>
                    {formatPosEUR(act.ingressos)}
                  </span>
                </div>
                <div className="text-right min-w-0">
                  <span className={theme.muted}>Despeses: </span>
                  <span className={`font-bold num-tabular ${theme.expenseText}`}>
                    {formatNegEUR(act.despeses)}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
      {/* Evita warning unused si darkMode es usa en variants */}
      <span className="hidden">{darkMode ? '' : ''}</span>
    </div>
  );
};
