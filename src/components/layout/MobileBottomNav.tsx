import React from 'react';
import { Compass, FileText, FolderKanban, LayoutDashboard, Receipt, Zap } from 'lucide-react';
import type { TabId, ThemeClasses } from '../../types/treasury';

interface MobileBottomNavProps {
  theme: ThemeClasses;
  activeTab: TabId;
  pendingTotalCount: number;
  onSelectTab: (tab: TabId) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  theme,
  activeTab,
  pendingTotalCount,
  onSelectTab,
}) => {
  const items: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'portada', label: 'Inici', icon: Compass },
    { id: 'control', label: 'Control', icon: LayoutDashboard },
    { id: 'moviments', label: 'Apunts', icon: Receipt },
    { id: 'actes', label: 'Actes', icon: FolderKanban },
    { id: 'pendents', label: 'Pendents', icon: Zap },
    { id: 'informes', label: 'Acta', icon: FileText },
  ];

  return (
    <nav
      aria-label="Navegació mòbil"
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl no-print pb-[env(safe-area-inset-bottom)] ${theme.bottomNavSurface}`}
    >
      <div className="grid grid-cols-6 items-center px-1 pt-1 pb-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[46px] py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                active ? theme.accentText : theme.muted
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-5 h-0.5 rounded-full bg-current"
                />
              )}
              <span className="relative flex items-center justify-center">
                <Icon className="w-[18px] h-[18px]" />
                {item.id === 'pendents' && pendingTotalCount > 0 && (
                  <span
                    aria-label={`${pendingTotalCount} pendents`}
                    className="absolute -top-2 -right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center num-tabular shadow-sm"
                  >
                    {pendingTotalCount > 9 ? '9+' : pendingTotalCount}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
