import React from 'react';
import {
  Calendar,
  Camera,
  Cloud,
  CloudOff,
  Lock,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Unlock,
} from 'lucide-react';
import type { FirebaseStatus, TabId, ThemeClasses } from '../../types/treasury';
import { DracEmblem } from '../ui/DracEmblem';

interface HeaderProps {
  darkMode: boolean;
  theme: ThemeClasses;
  selectedYear: string;
  yearsList: string[];
  fbStatus: FirebaseStatus;
  hasPinProtection: boolean;
  canEdit: boolean;
  onSelectTab: (tab: TabId) => void;
  onOpenSpotlight: () => void;
  onChangeYear: (year: string) => void;
  onAddYear: () => void;
  onOpenCloud: () => void;
  onOpenPin: () => void;
  onOpenReceiptCapture: () => void;
  onNewMovement: () => void;
  onToggleDarkMode: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  theme,
  selectedYear,
  yearsList,
  fbStatus,
  hasPinProtection,
  canEdit,
  onSelectTab,
  onOpenSpotlight,
  onChangeYear,
  onAddYear,
  onOpenCloud,
  onOpenPin,
  onOpenReceiptCapture,
  onNewMovement,
  onToggleDarkMode,
}) => {
  return (
    <header
      className={`sticky top-0 z-40 w-full border-b backdrop-blur-2xl no-print transition-colors duration-300 ${theme.header}`}
    >
      <div className="w-full px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-3 gap-y-2">
        {/* Esquerra: Emblema i Títol */}
        <button
          type="button"
          onClick={() => onSelectTab('portada')}
          className="order-1 flex items-center gap-2.5 sm:gap-3 text-left group cursor-pointer min-w-0 flex-1 sm:flex-none"
        >
          <DracEmblem size="md" />
          <div className="min-w-0">
            <div className="font-display font-black text-sm sm:text-lg leading-tight tracking-tight group-hover:text-yellow-400 transition-colors truncate">
              El Tresor del <span className={darkMode ? 'text-yellow-400' : 'text-amber-700'}>Drac</span>
            </div>
            <div className={`text-[11px] font-semibold hidden sm:block ${theme.muted}`}>
              Portal de Tresoreria
            </div>
          </div>
        </button>

        {/* Centre: Buscador Spotlight (⌘K) en pantalles grans */}
        <button
          type="button"
          onClick={onOpenSpotlight}
          className={`hidden lg:flex lg:order-2 items-center justify-between gap-4 w-72 xl:w-96 px-3.5 py-2 rounded-xl border text-xs transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
        >
          <span className={`flex items-center gap-2 truncate ${theme.muted}`}>
            <Search className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
            <span>Cercar moviments, actes o eina...</span>
          </span>
          <kbd
            className={`px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold shrink-0 ${
              darkMode
                ? 'bg-white/10 border-white/15 text-yellow-300'
                : 'bg-white border-[#cfe0c9] text-amber-800'
            }`}
          >
            ⌘K
          </kbd>
        </button>

        {/* Controls dreta: en mòbil es reparteixen netament en 2 files (0 overflow fins a 320px) i en >= sm en 1 fila */}
        <div className="contents sm:flex sm:order-3 sm:items-center sm:gap-2 sm:shrink-0">
          {/* Fila 2 en mòbil (< sm): Cerca, Exercici, Núvol, PIN */}
          <div
            className={`order-3 sm:order-1 w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 ${theme.divider}`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onOpenSpotlight}
                aria-label="Cerca ràpida"
                className={`lg:hidden p-2 rounded-xl border transition cursor-pointer shrink-0 ${theme.pill} hover:border-yellow-400/50`}
                title="Cerca ràpida (⌘K)"
              >
                <Search className="w-4 h-4 text-yellow-500" />
              </button>

              {/* Selector d'Exercici Anual + Botó (+) */}
              <div className={`inline-flex items-center rounded-xl border overflow-hidden shrink-0 ${theme.pill}`}>
                <div className="flex items-center gap-1 pl-2 sm:pl-2.5 pr-1 py-1.5 text-xs font-extrabold">
                  <Calendar className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                  <select
                    id="header-year-select"
                    name="selectedYear"
                    value={selectedYear}
                    onChange={(e) => onChangeYear(e.target.value)}
                    aria-label="Seleccionar exercici"
                    className="bg-transparent font-extrabold outline-none cursor-pointer pr-0.5 sm:pr-1 text-xs"
                  >
                    <option value="Tots" className={theme.option}>
                      Tots
                    </option>
                    {yearsList.map((yr) => (
                      <option key={yr} value={yr} className={theme.option}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={onAddYear}
                  aria-label="Afegir nou exercici anual"
                  className={`px-1.5 sm:px-2 py-1.5 border-l hover:bg-yellow-400/20 ${theme.accentText} transition cursor-pointer ${theme.divider}`}
                  title="Afegir nou exercici anual"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Estat Núvol Firebase */}
              <button
                type="button"
                onClick={onOpenCloud}
                aria-label="Estat de sincronització amb Firebase"
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                  fbStatus === 'synced'
                    ? darkMode
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-emerald-500/15 border-emerald-600/35 text-emerald-800'
                    : fbStatus === 'connecting'
                    ? darkMode
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                      : 'bg-amber-500/15 border-amber-600/35 text-amber-800'
                    : fbStatus === 'error'
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-500'
                    : `${theme.pill} hover:border-yellow-400/50`
                }`}
                title="Estat de sincronització amb Firebase"
              >
                {fbStatus === 'synced' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="inline sm:hidden md:inline">Núvol</span>
                  </>
                ) : fbStatus === 'connecting' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span className="inline sm:hidden md:inline">Connectant</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="inline sm:hidden md:inline">Local</span>
                  </>
                )}
              </button>

              {/* Seguretat PIN */}
              <button
                type="button"
                onClick={onOpenPin}
                aria-label={hasPinProtection ? 'Gestionar o desbloquejar PIN' : 'Configurar PIN de seguretat'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                  hasPinProtection && !canEdit
                    ? darkMode
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                      : 'bg-amber-500/15 border-amber-600/35 text-amber-800'
                    : `${theme.pill} hover:border-yellow-400/50`
                }`}
                title={
                  hasPinProtection
                    ? canEdit
                      ? 'Sessió desbloquejada (Gestionar PIN)'
                      : 'Bloquejat amb PIN (Desbloquejar)'
                    : 'Configurar PIN de seguretat'
                }
              >
                {hasPinProtection && !canEdit ? (
                  <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <Unlock className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                )}
                <span className="inline sm:hidden xl:inline">PIN</span>
              </button>
            </div>
          </div>

          {/* Fila 1 dreta en mòbil (< sm): Tiquet, + Nou moviment, Tema */}
          <div className="order-2 sm:order-2 flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenReceiptCapture}
              aria-label="Capturar foto de tiquet"
              className={`inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
              title="Capturar o pujar foto de tiquet"
            >
              <Camera className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-yellow-500 shrink-0" />
              <span className="hidden xl:inline">Tiquet</span>
            </button>

            <button
              type="button"
              onClick={onNewMovement}
              aria-label="Registrar nou moviment"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-300 hover:from-yellow-300 hover:to-yellow-200 text-[#14200f] font-extrabold text-xs shadow-[0_6px_20px_rgba(250,204,21,0.28)] border border-yellow-200/80 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Nou moviment</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Canviar a mode clar' : 'Canviar a mode fosc'}
              className={`p-2 rounded-xl border transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
              title={darkMode ? 'Canviar a mode clar' : 'Canviar a mode fosc'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-[#14200f]" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
