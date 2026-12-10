import React, { useState } from 'react';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Receipt,
  Smartphone,
  Zap,
} from 'lucide-react';
import type { TabId, ThemeClasses } from '../../types/treasury';

interface FloatingSidebarProps {
  darkMode: boolean;
  theme: ThemeClasses;
  activeTab: TabId;
  movementsCount: number;
  actsCount: number;
  pendingTotalCount: number;
  canEdit: boolean;
  onSelectTab: (tab: TabId) => void;
  onOpenBarClose: () => void;
  onOpenInstall: () => void;
}

export const FloatingSidebar: React.FC<FloatingSidebarProps> = ({
  darkMode,
  theme,
  activeTab,
  movementsCount,
  actsCount,
  pendingTotalCount,
  canEdit,
  onSelectTab,
  onOpenBarClose,
  onOpenInstall,
}) => {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);

  const isExpanded = hovered || pinned;

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | null;
  }> = [
    { id: 'portada', label: 'Portada', icon: Compass },
    { id: 'control', label: 'Centre de control', icon: LayoutDashboard },
    { id: 'moviments', label: 'Moviments', icon: Receipt, badge: movementsCount },
    { id: 'actes', label: 'Actes i Barres', icon: FolderKanban, badge: actsCount },
    {
      id: 'pendents',
      label: 'Pendents i Retorns',
      icon: Zap,
      badge: pendingTotalCount > 0 ? pendingTotalCount : null,
    },
    { id: 'informes', label: 'Informes i Acta PDF', icon: FileText },
  ];

  return (
    <aside
      aria-label="Navegació principal"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`hidden md:flex flex-col shrink-0 fixed left-4 top-24 z-40 transition-all duration-300 ease-out no-print ${
        isExpanded ? 'w-64' : 'w-[66px]'
      }`}
    >
      <div
        className={`rounded-3xl border p-3 space-y-2 transition-all duration-300 backdrop-blur-2xl ${
          darkMode
            ? 'bg-[#0b1709]/92 border-yellow-400/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_25px_55px_-12px_rgba(0,0,0,0.85)]'
            : 'bg-white/95 border-amber-500/35 shadow-2xl shadow-black/15'
        }`}
      >
        <div className="flex items-center justify-between px-1.5 py-1 min-h-[28px]">
          {isExpanded ? (
            <>
              <span className={`text-[10px] font-extrabold uppercase tracking-[0.18em] whitespace-nowrap ${theme.muted}`}>
                Navegació
              </span>
              <button
                type="button"
                onClick={() => {
                  setPinned((v) => !v);
                  if (pinned) setHovered(false);
                }}
                aria-label={pinned ? 'Desfixar menú lateral' : 'Fixar menú lateral'}
                title={pinned ? 'Desfixar menú' : 'Fixar menú obert (tàctil / tauleta)'}
                className={`p-1 rounded-lg border text-[10px] cursor-pointer transition ${
                  pinned ? theme.accentBadge : theme.pill
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setPinned(true)}
              aria-label="Expandir menú lateral"
              title="Expandir menú lateral"
              className="w-full flex items-center justify-center py-0.5 cursor-pointer group"
            >
              <ChevronRight className={`w-4 h-4 ${theme.accentText} group-hover:translate-x-0.5 transition-transform`} />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  if (!pinned) setHovered(false);
                }}
                aria-current={active ? 'page' : undefined}
                title={!isExpanded ? item.label : undefined}
                className={`w-full flex items-center ${
                  isExpanded ? 'justify-between px-3' : 'justify-center px-0'
                } gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                  active
                    ? 'bg-gradient-to-r from-yellow-400 to-amber-300 text-[#14200f] shadow-[0_6px_18px_rgba(250,204,21,0.3)] border border-yellow-200/70'
                    : darkMode
                    ? `${theme.muted} hover:bg-white/[0.06] hover:text-yellow-300`
                    : `${theme.muted} hover:bg-[#14200f]/[0.06] hover:text-[#14200f]`
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {isExpanded && <span className="truncate whitespace-nowrap">{item.label}</span>}
                </div>
                {isExpanded && item.badge !== undefined && item.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold num-tabular shrink-0 ${
                      active
                        ? 'bg-[#14200f]/15 text-[#14200f]'
                        : darkMode
                        ? 'bg-white/10 text-white/80'
                        : 'bg-[#14200f]/10 text-[#14200f]/80'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {!isExpanded && item.id === 'pendents' && pendingTotalCount > 0 && (
                  <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                )}
              </button>
            );
          })}
        </nav>

        {isExpanded && (
          <div className={`pt-3 border-t ${theme.divider} space-y-2 animate-view-enter`}>
            <button
              type="button"
              onClick={onOpenBarClose}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                darkMode
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-300'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-600/30 text-emerald-800'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 shrink-0" />
              <span>Arqueig Tancament Barra</span>
            </button>

            <div className={`p-3 rounded-2xl border ${theme.subCard}`}>
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className={theme.muted}>Rol d’Accés</span>
                <span className={canEdit ? theme.incomeText : theme.amberText}>
                  {canEdit ? 'Tresoreria' : 'Consulta'}
                </span>
              </div>
              <p className={`text-[11px] leading-relaxed ${theme.muted}`}>
                {canEdit
                  ? 'Edició activa. Tots els canvis es guarden i se sincronitzen.'
                  : 'Mode lectura. Introdueix el PIN per registrar moviments.'}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenInstall}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition cursor-pointer whitespace-nowrap ${theme.pill} hover:border-yellow-400/50`}
            >
              <Smartphone className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
              <span>Instal·lar App Mòbil</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
