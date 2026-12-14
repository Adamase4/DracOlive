import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Image,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { CHART_COLORS, DEFAULT_EVENT_LABEL, MONTH_OPTIONS, PAYMENT_METHODS } from '../../constants/treasury';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { AnimatedAmount } from '../ui/AnimatedAmount';
import type {
  ActProject,
  FilteredSummary,
  Movement,
  MovementFilters,
  SortColumn,
  SortDirection,
  ThemeClasses,
} from '../../types/treasury';
import {
  formatDateShort,
  formatEUR,
  formatNegEUR,
  formatPosEUR,
  formatSignedEUR,
} from '../../utils/formatters';
import { isValidReceiptSrc } from '../../utils/validation';

interface MovementsViewProps {
  darkMode: boolean;
  theme: ThemeClasses;
  selectedYear: string;
  totalYearCount: number;
  sortedMovements: Movement[];
  filteredSummary: FilteredSummary;
  searchQuery: string;
  activeFilters: MovementFilters;
  hasActiveFilters: boolean;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  acts: ActProject[];
  eventsList: string[];
  allCategories: string[];
  onChangeSearch: (q: string) => void;
  onUpdateFilter: <K extends keyof MovementFilters>(key: K, value: MovementFilters[K]) => void;
  onResetFilters: () => void;
  onSortColumn: (col: SortColumn) => void;
  onToggleSortDirection: () => void;
  onSelectMovement: (mov: Movement) => void;
  onPreviewReceipt: (mov: Movement) => void;
  onEditMovement: (mov: Movement) => void;
  onDeleteMovement: (mov: Movement) => void;
  onNewMovement: () => void;
  onImportSpreadsheet: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExportCsv: (subset?: Movement[]) => void;
  onBatchSettle?: (ids: string[]) => void;
}

const PAGE_STEP = 50;

const CATEGORY_COLOR_MAP: Record<string, string> = {
  Barres: CHART_COLORS[0],
  Begudes: CHART_COLORS[1],
  Material: CHART_COLORS[2],
  Pirotècnia: CHART_COLORS[3],
  Transport: CHART_COLORS[4],
  Furgo: CHART_COLORS[4],
  Seguretat: CHART_COLORS[5],
  Subvencions: CHART_COLORS[1],
  Patrocinis: CHART_COLORS[0],
  Quotes: CHART_COLORS[3],
};

function getCategoryColor(category: string): string {
  if (CATEGORY_COLOR_MAP[category]) return CATEGORY_COLOR_MAP[category];
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
  }
  return CHART_COLORS[hash % CHART_COLORS.length];
}

export const MovementsView: React.FC<MovementsViewProps> = ({
  darkMode,
  theme,
  selectedYear,
  totalYearCount,
  sortedMovements,
  filteredSummary,
  searchQuery,
  activeFilters,
  hasActiveFilters,
  sortColumn,
  sortDirection,
  acts,
  eventsList,
  allCategories,
  onChangeSearch,
  onUpdateFilter,
  onResetFilters,
  onSortColumn,
  onToggleSortDirection,
  onSelectMovement,
  onPreviewReceipt,
  onEditMovement,
  onDeleteMovement,
  onImportSpreadsheet,
  onExportCsv,
  onBatchSettle,
}) => {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filterKey = `${selectedYear}|${searchQuery}|${activeFilters.type}|${activeFilters.category}|${activeFilters.act}|${activeFilters.event}|${activeFilters.status}|${activeFilters.payment}|${activeFilters.month}|${sortColumn}|${sortDirection}`;
  const [pagination, setPagination] = useState<{ key: string; count: number }>({
    key: filterKey,
    count: PAGE_STEP,
  });

  const activeAdvancedFilterCount = [
    activeFilters.category !== 'totes',
    activeFilters.act !== 'tots',
    activeFilters.event !== 'tots',
    activeFilters.payment !== 'tots',
    activeFilters.status !== 'tots',
    activeFilters.type !== 'tots',
    activeFilters.month !== 'tots',
  ].filter(Boolean).length;

  const visibleCount = pagination.key === filterKey ? pagination.count : PAGE_STEP;
  const visibleMovements = sortedMovements.slice(0, visibleCount);
  const remaining = sortedMovements.length - visibleMovements.length;

  const visibleIdSet = new Set(visibleMovements.map((m) => m.id));
  const activeSelectedIds = selectedIds.filter((id) => visibleIdSet.has(id));
  const selectedMovements = visibleMovements.filter((m) => activeSelectedIds.includes(m.id));
  const selectedPendingCount = selectedMovements.filter(
    (m) => m.type === 'despesa' && (m.status === 'pendent' || m.pendingReturn)
  ).length;
  const allVisibleSelected =
    visibleMovements.length > 0 && activeSelectedIds.length === visibleMovements.length;

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleMovements.map((m) => m.id));
    }
  };

  const quickChip = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${
      active
        ? theme.primaryBtn
        : `${theme.subCard} border ${theme.muted} hover:text-current`
    }`;

  return (
    <div className="space-y-4">
      {/* Capçalera neta sense duplicar el botó primari + Nou moviment del header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Llibre de moviments</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Mostrant {sortedMovements.length} de {totalYearCount} registres ({selectedYear})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
            title="Importar fitxer Excel (.xlsx) o .csv"
          >
            <Download className="w-3.5 h-3.5 rotate-180" />
            <span>Importar Excel / CSV</span>
            <input
              type="file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={onImportSpreadsheet}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => onExportCsv()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Barra compacta: Cerca + Xips ràpids + Desplegable de filtres (resol el mur de 340px en mòbil) */}
      <div className={`rounded-2xl border p-3 sm:p-3.5 space-y-2.5 ${theme.card}`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] flex items-center">
            <Search className={`w-3.5 h-3.5 absolute left-3 pointer-events-none ${theme.muted}`} />
            <input
              id="movements-search"
              name="searchQuery"
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Cercar concepte, acte, membre..."
              aria-label="Cercar moviments"
              className={`w-full pl-9 pr-8 py-2 rounded-xl border text-xs outline-none ${theme.input}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearch('')}
                aria-label="Esborrar cerca"
                className={`absolute right-2.5 cursor-pointer ${theme.muted} hover:text-current`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs transition cursor-pointer shrink-0 ${
              filtersOpen || activeAdvancedFilterCount > 0 ? theme.warningBtn : theme.secondaryBtn
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filtres</span>
            {activeAdvancedFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[10px] font-bold num-tabular">
                {activeAdvancedFilterCount}
              </span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${theme.muted} hover:text-current ${theme.subtleHover}`}
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Netejar</span>
            </button>
          )}
        </div>

        {/* Xips ràpids d'accés en 1 toc */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              onUpdateFilter('type', 'tots');
              onUpdateFilter('status', 'tots');
            }}
            className={quickChip(activeFilters.type === 'tots' && activeFilters.status === 'tots')}
          >
            Tots
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateFilter('type', 'ingres');
              onUpdateFilter('status', 'tots');
            }}
            className={quickChip(activeFilters.type === 'ingres' && activeFilters.status === 'tots')}
          >
            Ingressos
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateFilter('type', 'despesa');
              onUpdateFilter('status', 'tots');
            }}
            className={quickChip(activeFilters.type === 'despesa' && activeFilters.status === 'tots')}
          >
            Despeses
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateFilter('type', 'tots');
              onUpdateFilter('status', 'retorn');
            }}
            className={quickChip(activeFilters.status === 'retorn')}
          >
            Retorns
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateFilter('type', 'tots');
              onUpdateFilter('status', 'pendent');
            }}
            className={quickChip(activeFilters.status === 'pendent')}
          >
            Pendents pagar
          </button>
        </div>

        {/* Panell desplegable de filtres avançats amb etiquetes completes sense truncar */}
        {filtersOpen && (
          <div
            className={`pt-2.5 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs ${theme.divider}`}
          >
            <select
              id="filter-type"
              name="filterType"
              aria-label="Filtrar per tipus"
              value={activeFilters.type}
              onChange={(e) => onUpdateFilter('type', e.target.value as MovementFilters['type'])}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="tots" className={theme.option}>Tipus: Tots</option>
              <option value="ingres" className={theme.option}>Ingressos</option>
              <option value="despesa" className={theme.option}>Despeses</option>
            </select>

            <select
              id="filter-category"
              name="filterCategory"
              aria-label="Filtrar per categoria"
              value={activeFilters.category}
              onChange={(e) => onUpdateFilter('category', e.target.value)}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="totes" className={theme.option}>Categoria: Totes</option>
              {allCategories.map((c) => (
                <option key={c} value={c} className={theme.option}>{c}</option>
              ))}
            </select>

            <select
              id="filter-act"
              name="filterAct"
              aria-label="Filtrar per acte"
              value={activeFilters.act}
              onChange={(e) => onUpdateFilter('act', e.target.value)}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="tots" className={theme.option}>Acte: Tots</option>
              {acts.map((a) => (
                <option key={a.id} value={a.name} className={theme.option}>{a.name}</option>
              ))}
            </select>

            <select
              id="filter-event"
              name="filterEvent"
              aria-label="Filtrar per esdeveniment"
              value={activeFilters.event}
              onChange={(e) => onUpdateFilter('event', e.target.value)}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="tots" className={theme.option}>Esdeveniment: Tots</option>
              {eventsList.map((ev) => (
                <option key={ev} value={ev} className={theme.option}>{ev}</option>
              ))}
            </select>

            <select
              id="filter-payment"
              name="filterPayment"
              aria-label="Filtrar per compte o mètode de pagament"
              value={activeFilters.payment}
              onChange={(e) => onUpdateFilter('payment', e.target.value)}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="tots" className={theme.option}>Mètode de pagament: Tots</option>
              <option value="banc" className={theme.option}>Compte bancari real</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm} className={theme.option}>{pm}</option>
              ))}
            </select>

            <select
              id="filter-status"
              name="filterStatus"
              aria-label="Filtrar per estat"
              value={activeFilters.status}
              onChange={(e) => onUpdateFilter('status', e.target.value as MovementFilters['status'])}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="tots" className={theme.option}>Estat: Tots</option>
              <option value="pagat" className={theme.option}>Liquidats</option>
              <option value="pendent" className={theme.option}>Pendents pagar</option>
              <option value="retorn" className={theme.option}>Retorns membres</option>
            </select>

            <select
              id="filter-month"
              name="filterMonth"
              aria-label="Filtrar per mes"
              value={activeFilters.month}
              onChange={(e) => onUpdateFilter('month', e.target.value)}
              className={`px-3 py-2 rounded-xl border font-semibold outline-none ${theme.input}`}
            >
              <option value="tots" className={theme.option}>Mes: Tots</option>
              {MONTH_OPTIONS.map((mo) => (
                <option key={mo.code} value={mo.code} className={theme.option}>
                  {mo.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Cinta compacta de Balanç Net / Filtrat */}
      <div
        className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 specular-top ${
          hasActiveFilters
            ? filteredSummary.net >= 0
              ? 'border-emerald-500/30 bg-emerald-500/8'
              : 'border-rose-500/30 bg-rose-500/8'
            : theme.card
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Calculator className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">
              {hasActiveFilters
                ? `Balanç filtrat (${filteredSummary.count} ${filteredSummary.count === 1 ? 'apunt' : 'apunts'})`
                : `Balanç net (${selectedYear} · ${filteredSummary.count} apunts)`}
            </div>
            <div className={`text-[11px] flex flex-wrap items-center gap-x-3 num-tabular ${theme.muted}`}>
              <span className={filteredSummary.ingressos === 0 ? theme.muted : theme.incomeText}>
                Ingressos {formatPosEUR(filteredSummary.ingressos)}
              </span>
              <span className={filteredSummary.despeses === 0 ? theme.muted : theme.expenseText}>
                Despeses {formatNegEUR(filteredSummary.despeses)}
              </span>
            </div>
          </div>
        </div>

        <div
          className={`font-display font-bold text-lg sm:text-xl num-tabular shrink-0 ${
            filteredSummary.net > 0
              ? theme.incomeText
              : filteredSummary.net < 0
              ? theme.expenseText
              : theme.muted
          }`}
        >
          <AnimatedAmount
            value={filteredSummary.net}
            formatter={(val) => (Math.abs(val) < 0.005 ? formatEUR(0) : formatSignedEUR(val))}
            splitDecimals
          />
        </div>
      </div>

      {/* Llistat de moviments */}
      <div className={`rounded-2xl border overflow-hidden ${theme.card}`}>
        {!isDesktop ? (
          <>
            {/* Ordenació mòbil compacta */}
            <div className={`px-4 py-2 border-b flex items-center justify-between gap-2 text-xs ${theme.divider}`}>
              <span className={`font-medium ${theme.muted}`}>Ordenar per</span>
              <div className="flex items-center gap-1.5">
                <select
                  id="mobile-sort-column"
                  name="sortColumn"
                  value={sortColumn}
                  onChange={(e) => onSortColumn(e.target.value as SortColumn)}
                  aria-label="Ordenar moviments per columna"
                  className={`px-2.5 py-1 rounded-lg border font-semibold outline-none ${theme.input}`}
                >
                  <option value="date" className={theme.option}>Data</option>
                  <option value="concept" className={theme.option}>Concepte</option>
                  <option value="act" className={theme.option}>Acte</option>
                  <option value="status" className={theme.option}>Estat</option>
                  <option value="amount" className={theme.option}>Import</option>
                </select>
                <button
                  type="button"
                  onClick={onToggleSortDirection}
                  aria-label="Canviar ordre ascendent o descendent"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs cursor-pointer ${theme.secondaryBtn}`}
                >
                  {sortDirection === 'asc' ? (
                    <>
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>Asc</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>Desc</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Targetes mòbil amb peu d'accions sempre alineat a la dreta */}
            <div className={`divide-y ${theme.divideList}`}>
              {visibleMovements.map((m) => (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectMovement(m)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectMovement(m);
                    }
                  }}
                  className="p-3.5 space-y-2 text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#EAB308]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`text-[11px] font-medium num-tabular truncate ${theme.muted}`}>
                        {formatDateShort(m.date)} · {m.act}
                      </div>
                      <div className="font-semibold text-[13px] mt-0.5 leading-snug">{m.concept}</div>
                    </div>
                    <div
                      className={`font-display font-bold text-sm num-tabular shrink-0 ${
                        m.type === 'ingres' ? theme.incomeText : theme.expenseText
                      }`}
                    >
                      {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                    </div>
                  </div>

                  <div className={`flex items-center justify-between gap-2 pt-2 border-t ${theme.divider}`}>
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${theme.subCard} ${theme.muted}`}>
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: getCategoryColor(m.category) }}
                        />
                        {m.category}
                      </span>
                      <span className={`text-[11px] truncate max-w-[130px] ${theme.muted}`}>
                        {m.paymentMethod}
                      </span>
                      {m.pendingReturn ? (
                        <span className={`px-2 py-0.5 rounded-full bg-amber-500/15 text-[10px] font-semibold ${theme.amberText}`}>
                          Retorn · {m.member}
                        </span>
                      ) : m.status === 'pendent' ? (
                        <span className={`px-2 py-0.5 rounded-full bg-rose-500/15 text-[10px] font-semibold ${theme.roseText}`}>
                          Pendent
                        </span>
                      ) : null}
                    </div>

                    <div
                      className="inline-flex items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isValidReceiptSrc(m.receiptImage) && (
                        <button
                          type="button"
                          onClick={() => onPreviewReceipt(m)}
                          aria-label={`Veure tiquet de ${m.concept}`}
                          className={`p-1.5 rounded-lg border cursor-pointer ${theme.subCard} ${theme.skyText}`}
                        >
                          <Image className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditMovement(m)}
                        aria-label={`Editar ${m.concept}`}
                        className={`p-1.5 rounded-lg border cursor-pointer ${theme.subCard} ${theme.muted} hover:text-current`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMovement(m)}
                        aria-label={`Eliminar ${m.concept}`}
                        className={`p-1.5 rounded-lg border cursor-pointer ${theme.subCard} ${theme.muted} hover:text-rose-500`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Taula d'escriptori neta, densa i sense soroll visual */
          <div className="overflow-x-auto custom-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] font-semibold ${
                    darkMode
                      ? 'border-white/[0.08] bg-[#0D120F] text-[#8F9E93]'
                      : 'border-[#E1E6DE] bg-[#F3F5F0] text-[#556459]'
                  }`}
                >
                  <th className="py-2.5 pl-4 pr-1 w-9">
                    <input
                      id="select-all-movements"
                      name="selectAllMovements"
                      type="checkbox"
                      aria-label="Seleccionar tots els moviments visibles"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      className="rounded accent-[#EAB308] cursor-pointer"
                    />
                  </th>
                  {(
                    [
                      { key: 'date' as SortColumn, label: 'Data', align: 'left' },
                      { key: 'concept' as SortColumn, label: 'Concepte', align: 'left' },
                      { key: 'act' as SortColumn, label: 'Acte i categoria', align: 'left' },
                      { key: 'status' as SortColumn, label: 'Estat', align: 'left' },
                      { key: 'amount' as SortColumn, label: 'Import', align: 'right' },
                    ] as const
                  ).map((col) => {
                    const isActive = sortColumn === col.key;
                    return (
                      <th
                        key={col.key}
                        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                        className={`py-2.5 px-4 ${col.align === 'right' ? 'text-right' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSortColumn(col.key)}
                          className={`group inline-flex items-center gap-1 font-semibold transition cursor-pointer ${
                            col.align === 'right' ? 'ml-auto flex-row-reverse' : ''
                          } ${isActive ? theme.accentText : 'hover:text-current'}`}
                        >
                          <span>{col.label}</span>
                          {isActive ? (
                            sortDirection === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 shrink-0 opacity-65 group-hover:opacity-100 transition-opacity" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                  <th className="py-2.5 px-4 text-right w-24">Accions</th>
                </tr>
              </thead>
              <tbody className={`divide-y text-xs ${theme.divideList}`}>
                {visibleMovements.map((m) => {
                  const showEventTag =
                    Boolean(m.esdeveniment) &&
                    m.esdeveniment !== DEFAULT_EVENT_LABEL &&
                    m.esdeveniment?.toLowerCase() !== m.act?.toLowerCase();

                  return (
                    <tr
                      key={m.id}
                      tabIndex={0}
                      onClick={() => onSelectMovement(m)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectMovement(m);
                        }
                      }}
                      className={`group cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#EAB308] ${
                        activeSelectedIds.includes(m.id)
                          ? darkMode
                            ? 'bg-[#EAB308]/[0.07]'
                            : 'bg-[#163020]/[0.05]'
                          : theme.subtleHover
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-1 w-9" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Seleccionar ${m.concept}`}
                          checked={activeSelectedIds.includes(m.id)}
                          onChange={() => toggleSelectId(m.id)}
                          className="rounded accent-[#EAB308] cursor-pointer"
                        />
                      </td>
                      <td className={`py-2.5 px-4 whitespace-nowrap num-tabular ${theme.muted}`}>
                        {formatDateShort(m.date)}
                      </td>
                      <td className="py-2.5 px-4 max-w-[360px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${
                              m.type === 'ingres'
                                ? 'bg-emerald-500/12 text-emerald-400'
                                : 'bg-rose-500/12 text-rose-400'
                            }`}
                          >
                            {m.type === 'ingres' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[13px] truncate">{m.concept}</div>
                            <div className={`text-[11px] truncate ${theme.muted}`}>
                              {m.paymentMethod} · {m.member}
                              {m.notes ? ` — ${m.notes}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium truncate max-w-[240px]">{m.act}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium border ${theme.subCard} ${theme.muted}`}>
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: getCategoryColor(m.category) }}
                            />
                            {m.category}
                          </span>
                          {showEventTag && (
                            <span className={`text-[10px] font-medium ${theme.muted}`}>
                              · {m.esdeveniment}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {m.pendingReturn ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-semibold ${theme.amberText}`}
                          >
                            <RefreshCw className="w-3 h-3" />
                            Retornar a {m.member}
                          </span>
                        ) : m.status === 'pendent' ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-[11px] font-semibold ${theme.roseText}`}
                          >
                            <Clock className="w-3 h-3" />
                            Pendent pagar
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${theme.muted}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80" />
                            Liquidat
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right whitespace-nowrap font-display font-bold text-sm num-tabular ${
                          m.type === 'ingres' ? theme.incomeText : theme.expenseText
                        }`}
                      >
                        {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1 opacity-55 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                          {isValidReceiptSrc(m.receiptImage) && (
                            <button
                              type="button"
                              onClick={() => onPreviewReceipt(m)}
                              aria-label={`Veure foto del tiquet de ${m.concept}`}
                              className={`p-1.5 rounded-lg transition cursor-pointer ${theme.skyText} ${theme.subtleHover}`}
                              title="Veure foto del tiquet"
                            >
                              <Image className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditMovement(m)}
                            aria-label={`Editar moviment ${m.concept}`}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${theme.muted} hover:text-current ${theme.subtleHover}`}
                            title="Editar moviment"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMovement(m)}
                            aria-label={`Eliminar moviment ${m.concept}`}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${theme.muted} hover:text-rose-500 hover:bg-rose-500/10`}
                            title="Eliminar moviment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {remaining > 0 && (
          <div className={`p-3.5 border-t text-center ${theme.divider}`}>
            <button
              type="button"
              onClick={() =>
                setPagination((prev) => ({
                  key: filterKey,
                  count: (prev.key === filterKey ? prev.count : PAGE_STEP) + PAGE_STEP,
                }))
              }
              className={`px-4 py-2 rounded-xl text-xs cursor-pointer transition ${theme.secondaryBtn}`}
            >
              Carregar {Math.min(remaining, PAGE_STEP)} moviments més ({remaining} restants)
            </button>
          </div>
        )}

        {sortedMovements.length === 0 && (
          <div className="p-8 text-center space-y-2">
            <div className="font-display font-bold text-sm">
              Cap moviment coincideix amb els filtres actuals
            </div>
            <div className={`text-xs num-tabular ${theme.muted}`}>
              Prova a ampliar la cerca o restablir els filtres.
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className={`mt-1 px-4 py-2 rounded-xl text-xs cursor-pointer transition ${theme.primaryBtn}`}
              >
                Netejar filtres
              </button>
            )}
          </div>
        )}
      </div>

      {/* Barra flotant d'accions en lot (portal al body per mantenir-se sempre visible al viewport) */}
      {isDesktop &&
        activeSelectedIds.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,36rem)] pointer-events-none">
            <div
              role="region"
              aria-label="Accions en lot"
              className={`pointer-events-auto rounded-2xl border px-4 py-2.5 flex items-center justify-between gap-3 animate-view-enter specular-top ${theme.sidebarSurface} ${
                darkMode ? 'text-[#F4F6F3]' : 'text-[#121B14]'
              }`}
            >
              <span className="text-xs font-bold num-tabular">
                {activeSelectedIds.length}{' '}
                {activeSelectedIds.length === 1 ? 'apunt seleccionat' : 'apunts seleccionats'}
              </span>
              <div className="flex items-center gap-2">
                {selectedPendingCount > 0 && onBatchSettle && (
                  <button
                    type="button"
                    onClick={() => {
                      onBatchSettle(activeSelectedIds);
                      setSelectedIds([]);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${theme.whatsappBtn}`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Liquidar ({selectedPendingCount})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onExportCsv(selectedMovements)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs cursor-pointer ${theme.secondaryBtn}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  aria-label="Cancel·lar selecció"
                  className={`p-1.5 rounded-lg cursor-pointer ${theme.muted} hover:text-current`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
