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
    { id: 'portada', label: 'Portada', icon: Compass },
    { id: 'control', label: 'Control', icon: LayoutDashboard },
    { id: 'moviments', label: 'Apunts', icon: Receipt },
    { id: 'actes', label: 'Actes', icon: FolderKanban },
    { id: 'pendents', label: 'Pendents', icon: Zap },
    { id: 'informes', label: 'Acta', icon: FileText },
  ];

  return (
    <nav
      aria-label="Navegació mòbil"
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-md no-print pb-[env(safe-area-inset-bottom)] ${theme.header}`}
    >
      <div className="grid grid-cols-6 items-center py-1.5 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 text-[10px] font-bold cursor-pointer transition-colors ${
                active ? theme.accentText : theme.muted
              }`}
            >
              <span className="relative">
                <Icon className="w-4 h-4" />
                {item.id === 'pendents' && pendingTotalCount > 0 && (
                  <span
                    aria-label={`${pendingTotalCount} pendents`}
                    className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center num-tabular"
                  >
                    {pendingTotalCount > 9 ? '9+' : pendingTotalCount}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
