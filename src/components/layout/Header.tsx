import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Cloud,
  CloudOff,
  Lock,
  Moon,
  MoreHorizontal,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [mobileMenuOpen]);

  const statusDotColor =
    fbStatus === 'error'
      ? 'bg-rose-500'
      : hasPinProtection && !canEdit
      ? 'bg-amber-400'
      : fbStatus === 'synced'
      ? 'bg-emerald-400'
      : 'bg-amber-400';

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b backdrop-blur-xl no-print transition-colors duration-200 ${theme.header}`}
    >
      <div className="w-full px-3 sm:px-6 h-14 sm:h-15 flex items-center justify-between gap-2 sm:gap-4">
        {/* Esquerra: Marca */}
        <button
          type="button"
          onClick={() => onSelectTab('portada')}
          className="flex items-center gap-2.5 text-left group cursor-pointer min-w-0 shrink-0"
        >
          <DracEmblem size="md" />
          <div className="min-w-0">
            <div className="font-display font-bold text-[15px] sm:text-base leading-tight tracking-tight truncate">
              <span className="sm:hidden">Tresor Drac</span>
              <span className="hidden sm:inline">El Tresor del Drac</span>
            </div>
            <div className={`text-[11px] font-medium hidden md:block ${theme.muted}`}>
              Portal de tresoreria
            </div>
          </div>
        </button>

        {/* Centre: Buscador Spotlight (⌘K) en escriptori */}
        <button
          type="button"
          onClick={onOpenSpotlight}
          className={`hidden lg:flex items-center justify-between gap-4 w-72 xl:w-96 px-3.5 py-2 rounded-xl border text-xs transition cursor-pointer ${theme.pill} hover:border-[#EAB308]/50`}
        >
          <span className={`flex items-center gap-2 truncate ${theme.muted}`}>
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>Cercar moviments, actes o eines...</span>
          </span>
          <kbd
            className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${
              darkMode
                ? 'bg-white/[0.06] border-white/[0.1] text-[#8F9E93]'
                : 'bg-[#F3F5F0] border-[#D9E0D5] text-[#556459]'
            }`}
          >
            ⌘K
          </kbd>
        </button>

        {/* Dreta: Controls unificats (1 fila neta tant en mòbil com en escriptori) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Selector d'Exercici Anual */}
          <div className={`inline-flex items-center rounded-xl border overflow-hidden h-9 ${theme.pill}`}>
            <div className="flex items-center gap-1.5 pl-2.5 pr-1 text-xs font-bold">
              <Calendar className={`w-3.5 h-3.5 shrink-0 hidden sm:inline ${theme.muted}`} />
              <select
                id="header-year-select"
                name="selectedYear"
                value={selectedYear}
                onChange={(e) => onChangeYear(e.target.value)}
                aria-label="Seleccionar exercici"
                className="bg-transparent font-bold outline-none cursor-pointer pr-0.5 text-xs"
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
              className={`h-full px-2 border-l transition cursor-pointer ${theme.divider} ${theme.subtleHover} ${theme.muted} hover:text-current`}
              title="Afegir nou exercici anual"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Càpsula unificada d'utilitats en >= sm (sense 6 caixes disperses) */}
          <div className={`hidden sm:inline-flex items-center rounded-xl border h-9 p-0.5 gap-0.5 ${theme.pill}`}>
            <button
              type="button"
              onClick={onOpenSpotlight}
              aria-label="Cerca ràpida"
              title="Cerca ràpida (⌘K)"
              className={`lg:hidden h-8 w-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${theme.subtleHover}`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onOpenCloud}
              aria-label="Estat de sincronització amb Firebase"
              title="Sincronització amb Firebase"
              className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${theme.subtleHover}`}
            >
              {fbStatus === 'synced' ? (
                <Cloud className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : fbStatus === 'connecting' ? (
                <RefreshCw className="w-3.5 h-3.5 text-amber-500 animate-spin shrink-0" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span className="hidden xl:inline">
                {fbStatus === 'synced' ? 'Núvol' : fbStatus === 'connecting' ? 'Connectant' : 'Local'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPin}
              aria-label={hasPinProtection ? 'Gestionar o desbloquejar PIN' : 'Configurar PIN'}
              title={
                hasPinProtection
                  ? canEdit
                    ? 'Sessió desbloquejada (Gestionar PIN)'
                    : 'Bloquejat amb PIN'
                  : 'Configurar PIN'
              }
              className={`h-8 px-2 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${theme.subtleHover}`}
            >
              {hasPinProtection && !canEdit ? (
                <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              ) : (
                <Unlock className={`w-3.5 h-3.5 shrink-0 ${theme.muted}`} />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenReceiptCapture}
              aria-label="Capturar foto de tiquet"
              title="Capturar o pujar foto de tiquet"
              className={`h-8 px-2 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${theme.subtleHover}`}
            >
              <Camera className={`w-3.5 h-3.5 shrink-0 ${theme.muted}`} />
              <span className="hidden xl:inline">Tiquet</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Canviar a mode clar' : 'Canviar a mode fosc'}
              title={darkMode ? 'Mode clar' : 'Mode fosc'}
              className={`h-8 w-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${theme.subtleHover}`}
            >
              {darkMode ? (
                <Sun className="w-3.5 h-3.5 text-[#EAB308]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#163020]" />
              )}
            </button>
          </div>

          {/* CTA Primari únic global */}
          <button
            type="button"
            onClick={onNewMovement}
            aria-label="Registrar nou moviment"
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl text-xs transition cursor-pointer ${theme.primaryBtn}`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Nou moviment</span>
          </button>

          {/* Menú compacte d'utilitats en mòbil (< sm) */}
          <div className="relative sm:hidden" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Obrir opcions i eines"
              aria-expanded={mobileMenuOpen}
              className={`relative h-9 w-9 rounded-xl border inline-flex items-center justify-center transition cursor-pointer ${theme.pill}`}
            >
              <MoreHorizontal className="w-4 h-4" />
              <span
                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${statusDotColor}`}
                aria-hidden="true"
              />
            </button>

            {mobileMenuOpen && (
              <div
                className={`absolute right-0 mt-2 w-56 rounded-2xl border p-1.5 space-y-0.5 z-50 animate-view-enter ${theme.sidebarSurface}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSpotlight();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${theme.subtleHover}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-[#EAB308]" />
                    <span>Cerca ràpida</span>
                  </span>
                  <span className={`text-[10px] ${theme.muted}`}>⌘K</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenReceiptCapture();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${theme.subtleHover}`}
                >
                  <Camera className="w-4 h-4 text-[#EAB308]" />
                  <span>Capturar foto de tiquet</span>
                </button>

                <div className={`my-1 border-t ${theme.divider}`} />

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenCloud();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${theme.subtleHover}`}
                >
                  <span className="flex items-center gap-2.5">
                    {fbStatus === 'synced' ? (
                      <Cloud className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <CloudOff className="w-4 h-4 text-amber-500" />
                    )}
                    <span>Núvol Firebase</span>
                  </span>
                  <span className={`text-[10px] font-bold ${fbStatus === 'synced' ? theme.incomeText : theme.amberText}`}>
                    {fbStatus === 'synced' ? 'Actiu' : 'Local'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPin();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${theme.subtleHover}`}
                >
                  <span className="flex items-center gap-2.5">
                    {hasPinProtection && !canEdit ? (
                      <Lock className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Unlock className={`w-4 h-4 ${theme.muted}`} />
                    )}
                    <span>Seguretat PIN</span>
                  </span>
                  <span className={`text-[10px] font-bold ${canEdit ? theme.incomeText : theme.amberText}`}>
                    {canEdit ? 'Obert' : 'Bloquejat'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onToggleDarkMode();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${theme.subtleHover}`}
                >
                  {darkMode ? (
                    <>
                      <Sun className="w-4 h-4 text-[#EAB308]" />
                      <span>Canviar a mode clar</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-[#163020]" />
                      <span>Canviar a mode fosc</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
