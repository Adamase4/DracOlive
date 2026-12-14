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
    <>
      {/* Velo subtil quan el menú s'expandeix sobre el contingut en escriptori */}
      {isExpanded && (
        <div
          aria-hidden="true"
          onClick={() => {
            setPinned(false);
            setHovered(false);
          }}
          className={`hidden md:block fixed inset-0 z-30 transition-opacity duration-200 no-print ${
            darkMode ? 'bg-black/30 backdrop-blur-[1px]' : 'bg-[#121B14]/12 backdrop-blur-[1px]'
          }`}
        />
      )}

      <aside
        aria-label="Navegació principal"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`hidden md:flex flex-col shrink-0 fixed left-4 top-20 z-40 transition-all duration-250 ease-out no-print ${
          isExpanded ? 'w-64' : 'w-[62px]'
        }`}
      >
        <div className={`rounded-2xl border p-2.5 space-y-2 transition-all duration-250 specular-top ${theme.sidebarSurface}`}>
          <div className="flex items-center justify-between px-1.5 py-1 min-h-[26px]">
            {isExpanded ? (
              <>
                <span className={`text-[11px] font-semibold whitespace-nowrap ${theme.muted}`}>
                  Navegació
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPinned((v) => !v);
                    if (pinned) setHovered(false);
                  }}
                  aria-label={pinned ? 'Desfixar menú lateral' : 'Fixar menú lateral'}
                  title={pinned ? 'Desfixar menú' : 'Fixar menú obert'}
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
                <ChevronRight
                  className={`w-4 h-4 ${theme.muted} group-hover:text-current group-hover:translate-x-0.5 transition-all`}
                />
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
                  } gap-2 py-2.5 rounded-xl text-xs transition-all duration-150 cursor-pointer relative ${
                    active
                      ? darkMode
                        ? 'bg-[#EAB308]/14 text-[#FACC15] font-bold border border-[#EAB308]/32 shadow-[0_0_22px_-6px_rgba(234,179,8,0.55)]'
                        : 'bg-[#163020] text-[#FACC15] font-bold border border-[#163020] shadow-[0_6px_18px_-8px_rgba(22,48,32,0.55)]'
                      : `${theme.muted} font-medium border border-transparent ${theme.subtleHover} hover:text-current`
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full ${
                        darkMode
                          ? 'bg-[#EAB308] shadow-[0_0_10px_rgba(234,179,8,0.85)]'
                          : 'bg-[#FACC15]'
                      }`}
                    />
                  )}
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {isExpanded && <span className="truncate whitespace-nowrap">{item.label}</span>}
                  </div>
                  {isExpanded && item.badge !== undefined && item.badge !== null && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold num-tabular shrink-0 ${
                        active
                          ? darkMode
                            ? 'bg-[#EAB308]/20 text-[#FACC15]'
                            : 'bg-white/15 text-[#FACC15]'
                          : darkMode
                          ? 'bg-white/[0.08] text-[#C5D0C8]'
                          : 'bg-[#EDF0EA] text-[#37483B]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {!isExpanded && item.id === 'pendents' && pendingTotalCount > 0 && (
                    <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
              );
            })}
          </nav>

          {isExpanded && (
            <div className={`pt-2.5 border-t ${theme.divider} space-y-2`}>
              <button
                type="button"
                onClick={onOpenBarClose}
                className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs transition cursor-pointer whitespace-nowrap ${theme.secondaryBtn}`}
              >
                <Calculator className={`w-3.5 h-3.5 shrink-0 ${theme.accentText}`} />
                <span>Arqueig de barra</span>
              </button>

              <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                  <span className={theme.muted}>Mode d’accés</span>
                  <span className={canEdit ? theme.incomeText : theme.amberText}>
                    {canEdit ? 'Tresoreria' : 'Consulta'}
                  </span>
                </div>
                <p className={`text-[11px] leading-relaxed ${theme.muted}`}>
                  {canEdit
                    ? 'Edició activa amb sincronització automàtica.'
                    : 'Mode lectura. Desbloqueja el PIN per editar.'}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenInstall}
                className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${theme.subtleHover} ${theme.muted} hover:text-current`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>Instal·lar app mòbil</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
