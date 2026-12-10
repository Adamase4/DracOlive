import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Filter,
  Image,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_EVENT_LABEL, PAYMENT_METHODS } from '../../constants/treasury';
import { useMediaQuery } from '../../hooks/useMediaQuery';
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
  onExportCsv: () => void;
}

const PAGE_STEP = 50;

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
  onNewMovement,
  onImportSpreadsheet,
  onExportCsv,
}) => {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const filterKey = `${selectedYear}|${searchQuery}|${activeFilters.type}|${activeFilters.category}|${activeFilters.act}|${activeFilters.event}|${activeFilters.status}|${activeFilters.payment}|${sortColumn}|${sortDirection}`;
  const [pagination, setPagination] = useState<{ key: string; count: number }>({
    key: filterKey,
    count: PAGE_STEP,
  });

  const visibleCount = pagination.key === filterKey ? pagination.count : PAGE_STEP;
  const visibleMovements = sortedMovements.slice(0, visibleCount);
  const remaining = sortedMovements.length - visibleMovements.length;

  return (
    <div className="space-y-5 animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black">Llibre de Moviments</h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Mostrant {sortedMovements.length} de {totalYearCount} registres ({selectedYear})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
            title="Importar fitxer Excel (.xlsx) o .csv"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500 rotate-180" />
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
            onClick={onExportCsv}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill}`}
          >
            <Download className="w-3.5 h-3.5 text-yellow-500" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={onNewMovement}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nou apunt</span>
          </button>
        </div>
      </div>

      {/* Barra de filtres i cerca */}
      <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2.5 text-xs ${theme.card}`}>
        <div className="lg:col-span-2 relative flex items-center">
          <Search className="w-3.5 h-3.5 text-yellow-500 absolute left-3 pointer-events-none" />
          <input
            id="movements-search"
            name="searchQuery"
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Cercar concepte, furgo, acte..."
            aria-label="Cercar moviments"
            className={`w-full pl-9 pr-8 py-2 rounded-xl border outline-none ${theme.input}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Esborrar cerca"
              className={`absolute right-2.5 cursor-pointer ${theme.muted} hover:text-yellow-500`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          id="filter-type"
          name="filterType"
          aria-label="Filtrar per tipus"
          value={activeFilters.type}
          onChange={(e) => onUpdateFilter('type', e.target.value as MovementFilters['type'])}
          className={`px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
        >
          <option value="tots" className={theme.option}>Tipus: Tots</option>
          <option value="ingres" className={theme.option}>+ Ingressos</option>
          <option value="despesa" className={theme.option}>- Despeses</option>
        </select>

        <select
          id="filter-category"
          name="filterCategory"
          aria-label="Filtrar per categoria"
          value={activeFilters.category}
          onChange={(e) => onUpdateFilter('category', e.target.value)}
          className={`px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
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
          className={`px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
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
          className={`px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
        >
          <option value="tots" className={theme.option}>Esdev.: Tots</option>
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
          className={`px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
        >
          <option value="tots" className={theme.option}>Mètode: Tots</option>
          <option value="banc" className={theme.option}>Compte Bancari Real</option>
          {PAYMENT_METHODS.map((pm) => (
            <option key={pm} value={pm} className={theme.option}>{pm}</option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <select
            id="filter-status"
            name="filterStatus"
            aria-label="Filtrar per estat"
            value={activeFilters.status}
            onChange={(e) => onUpdateFilter('status', e.target.value as MovementFilters['status'])}
            className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
          >
            <option value="tots" className={theme.option}>Estat: Tots</option>
            <option value="pagat" className={theme.option}>Liquidats</option>
            <option value="pendent" className={theme.option}>Pendents pagar</option>
            <option value="retorn" className={theme.option}>Retorns membres</option>
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              aria-label="Netejar filtres"
              className={`p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 cursor-pointer shrink-0 ${theme.expenseText}`}
              title="Netejar filtres"
            >
              <Filter className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Marcador dinàmic de Balanç */}
      <div
        className={`rounded-2xl border px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
          hasActiveFilters
            ? filteredSummary.net >= 0
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-rose-500/40 bg-rose-500/10'
            : theme.card
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              hasActiveFilters
                ? filteredSummary.net >= 0
                  ? `bg-emerald-500/20 ${theme.incomeText}`
                  : `bg-rose-500/20 ${theme.expenseText}`
                : `bg-yellow-400/15 ${theme.accentText}`
            }`}
          >
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold flex flex-wrap items-center gap-2">
              <span>
                {hasActiveFilters
                  ? `Total / Balanç filtrat (${filteredSummary.count} ${
                      filteredSummary.count === 1 ? 'apunt' : 'apunts'
                    })`
                  : `Balanç Net (${selectedYear} · ${filteredSummary.count} apunts)`}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold transition cursor-pointer ${theme.pill}`}
                >
                  <X className="w-3 h-3" />
                  <span>Netejar filtres</span>
                </button>
              )}
            </div>
            <div className={`text-[11px] flex flex-wrap items-center gap-x-3 gap-y-0.5 num-tabular mt-0.5 ${theme.muted}`}>
              <span className={`font-bold ${theme.incomeText}`}>
                Ingressos: {formatPosEUR(filteredSummary.ingressos)}
              </span>
              <span className={`font-bold ${theme.expenseText}`}>
                Despeses: {formatNegEUR(filteredSummary.despeses)}
              </span>
              {activeFilters.payment === 'banc' && (
                <span className={`font-bold ${theme.skyText}`}>· Operacions liquidades al banc</span>
              )}
            </div>
          </div>
        </div>

        <div
          className={`font-display font-black text-xl sm:text-2xl num-tabular ${
            filteredSummary.net > 0
              ? theme.incomeText
              : filteredSummary.net < 0
              ? theme.expenseText
              : theme.muted
          }`}
        >
          {formatSignedEUR(filteredSummary.net)}
        </div>
      </div>

      {/* Contenidor de llistat (renderitza NOMÉS vista mòbil o escriptori segons viewport) */}
      <div className={`rounded-2xl border overflow-hidden ${theme.card}`}>
        {!isDesktop ? (
          <>
            {/* Ordenació mòbil */}
            <div className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 text-xs ${theme.divider}`}>
              <span className={`font-bold ${theme.muted}`}>Ordenar per:</span>
              <div className="flex items-center gap-1.5">
                <select
                  id="mobile-sort-column"
                  name="sortColumn"
                  value={sortColumn}
                  onChange={(e) => onSortColumn(e.target.value as SortColumn)}
                  aria-label="Ordenar moviments per columna"
                  className={`px-2.5 py-1.5 rounded-lg border font-bold outline-none ${theme.input}`}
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
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${theme.pill}`}
                >
                  {sortDirection === 'asc' ? (
                    <>
                      <ArrowUp className="w-3.5 h-3.5 text-yellow-500" />
                      <span>Asc</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-3.5 h-3.5 text-yellow-500" />
                      <span>Desc</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Targetes mòbil */}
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
                  className="p-4 space-y-2.5 text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yellow-400"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`text-[11px] font-semibold num-tabular ${theme.muted}`}>
                        {formatDateShort(m.date)} · {m.act}
                      </div>
                      <div className="font-bold text-sm mt-0.5 leading-snug">{m.concept}</div>
                    </div>
                    <div
                      className={`font-display font-black text-base num-tabular shrink-0 ${
                        m.type === 'ingres' ? theme.incomeText : theme.expenseText
                      }`}
                    >
                      {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${theme.pill}`}>
                        {m.category}
                      </span>
                      {m.esdeveniment && m.esdeveniment !== DEFAULT_EVENT_LABEL && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${theme.accentBadge}`}>
                          {m.esdeveniment}
                        </span>
                      )}
                      <span className={`text-[11px] ${theme.muted}`}>{m.paymentMethod}</span>
                      {m.pendingReturn ? (
                        <span className={`px-2 py-0.5 rounded-full bg-amber-500/15 text-[10px] font-bold ${theme.amberText}`}>
                          Retornar a {m.member}
                        </span>
                      ) : m.status === 'pendent' ? (
                        <span className={`px-2 py-0.5 rounded-full bg-rose-500/15 text-[10px] font-bold ${theme.roseText}`}>
                          Pendent pagar
                        </span>
                      ) : null}
                    </div>

                    <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {isValidReceiptSrc(m.receiptImage) && (
                        <button
                          type="button"
                          onClick={() => onPreviewReceipt(m)}
                          aria-label={`Veure tiquet de ${m.concept}`}
                          className={`p-2 rounded-lg bg-sky-500/15 cursor-pointer ${theme.skyText}`}
                          title="Veure foto del tiquet"
                        >
                          <Image className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditMovement(m)}
                        aria-label={`Editar ${m.concept}`}
                        className={`p-2 rounded-lg border cursor-pointer ${theme.pill}`}
                        title="Editar moviment"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMovement(m)}
                        aria-label={`Eliminar ${m.concept}`}
                        className={`p-2 rounded-lg bg-rose-500/15 cursor-pointer ${theme.expenseText}`}
                        title="Eliminar moviment"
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
          /* Taula d'escriptori */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] uppercase tracking-wider font-extrabold ${
                    darkMode
                      ? 'border-[#22381c] bg-[#0e190b] text-white/65'
                      : 'border-[#dce6d7] bg-[#f8faf7] text-[#14200f]/65'
                  }`}
                >
                  {(
                    [
                      { key: 'date' as SortColumn, label: 'Data', align: 'left' },
                      { key: 'concept' as SortColumn, label: 'Concepte i Notes', align: 'left' },
                      { key: 'act' as SortColumn, label: 'Acte / Esdeveniment', align: 'left' },
                      { key: 'status' as SortColumn, label: 'Estat', align: 'left' },
                      { key: 'amount' as SortColumn, label: 'Import', align: 'right' },
                    ] as const
                  ).map((col) => {
                    const isActive = sortColumn === col.key;
                    return (
                      <th
                        key={col.key}
                        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                        className={`py-3.5 px-4 ${col.align === 'right' ? 'text-right' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSortColumn(col.key)}
                          className={`group inline-flex items-center gap-1.5 uppercase tracking-wider font-extrabold transition cursor-pointer ${
                            col.align === 'right' ? 'ml-auto flex-row-reverse' : ''
                          } ${isActive ? theme.accentText : 'hover:text-yellow-500'}`}
                        >
                          <span>{col.label}</span>
                          {isActive ? (
                            sortDirection === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                  <th className="py-3.5 px-4 text-right">Accions</th>
                </tr>
              </thead>
              <tbody className={`divide-y text-xs ${theme.divideList}`}>
                {visibleMovements.map((m) => (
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
                    className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yellow-400 ${theme.subtleHover}`}
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium num-tabular">
                      {formatDateShort(m.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-sm">{m.concept}</div>
                      <div className={`text-[11px] ${theme.muted}`}>
                        {m.paymentMethod} · {m.member}
                        {m.notes ? ` — ${m.notes}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold">{m.act}</div>
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${theme.pill}`}>
                          {m.category}
                        </span>
                        {m.esdeveniment && m.esdeveniment !== DEFAULT_EVENT_LABEL && (
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${theme.accentBadge}`}>
                            {m.esdeveniment}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {m.pendingReturn ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold ${theme.amberText}`}
                        >
                          <RefreshCw className="w-3 h-3" />
                          Retornar a {m.member}
                        </span>
                      ) : m.status === 'pendent' ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-[11px] font-bold ${theme.roseText}`}
                        >
                          <Clock className="w-3 h-3" />
                          Pendent pagar
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold ${theme.emeraldText}`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Liquidat
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right whitespace-nowrap font-display font-black text-sm num-tabular ${
                        m.type === 'ingres' ? theme.incomeText : theme.expenseText
                      }`}
                    >
                      {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {isValidReceiptSrc(m.receiptImage) && (
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(m)}
                            aria-label={`Veure foto del tiquet de ${m.concept}`}
                            className={`p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 transition cursor-pointer ${theme.skyText}`}
                            title="Veure foto del tiquet"
                          >
                            <Image className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditMovement(m)}
                          aria-label={`Editar moviment ${m.concept}`}
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                          title="Editar moviment"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMovement(m)}
                          aria-label={`Eliminar moviment ${m.concept}`}
                          className={`p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 transition cursor-pointer ${theme.expenseText}`}
                          title="Eliminar moviment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {remaining > 0 && (
          <div className={`p-4 border-t text-center ${theme.divider}`}>
            <button
              type="button"
              onClick={() =>
                setPagination((prev) => ({
                  key: filterKey,
                  count: (prev.key === filterKey ? prev.count : PAGE_STEP) + PAGE_STEP,
                }))
              }
              className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition hover:border-yellow-400 ${theme.pill}`}
            >
              Carregar {Math.min(remaining, PAGE_STEP)} moviments més ({remaining} restants)
            </button>
          </div>
        )}

        {sortedMovements.length === 0 && (
          <div className="p-8 text-center space-y-2">
            <div className="font-display font-bold text-sm">
              Cap moviment coincideix amb la cerca o els filtres aplicats
            </div>
            <div className={`text-xs num-tabular ${theme.muted}`}>
              Ingressos: 0,00 € · Despeses: 0,00 € · Total filtrat: 0,00 €
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-1 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs cursor-pointer transition"
              >
                Netejar filtres i mostrar tots els moviments
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
