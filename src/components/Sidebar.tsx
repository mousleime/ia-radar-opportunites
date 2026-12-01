import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  ClipboardCheck,
  Compass,
  History,
  Menu,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { AppSection } from '../types';

interface SidebarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  favoritesCount: number;
  validatedCount: number;
  plansCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Tableau de bord', icon: BarChart3 },
  { id: 'radar', label: 'Radar des opportunités', icon: Compass },
  { id: 'analysis', label: 'Analyse intelligente', icon: Activity },
  { id: 'plans', label: "Plans d'action", icon: ClipboardCheck },
  { id: 'capital', label: 'Gestion du capital', icon: Wallet },
  { id: 'history', label: 'Historique & Paramètres', icon: History },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  favoritesCount,
  validatedCount,
  plansCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const handleNav = (id: AppSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1120] text-slate-100 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
              <Briefcase className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-white leading-tight">
              IA DU RADAR
              <span className="block text-[11px] font-medium text-violet-300">
                DES OPPORTUNITÉS
              </span>
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fermer le menu"
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigation principale" className="flex-1 space-y-1 px-3 py-5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          let countText: string | null = null;
          if (item.id === 'radar' && favoritesCount > 0) {
            countText = `${favoritesCount} fav.`;
          } else if (item.id === 'plans' && plansCount > 0) {
            countText = `${plansCount}`;
          } else if (item.id === 'dashboard' && validatedCount > 0) {
            countText = `${validatedCount} val.`;
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`group flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:bg-[#141D35] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-violet-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {countText && (
                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    isActive ? 'text-violet-100' : 'text-slate-400'
                  }`}
                >
                  {countText}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Safety reminder & analyst profile */}
      <div className="border-t border-slate-800/80 p-4 space-y-4">
        <div className="rounded-lg border border-slate-800 bg-[#11192E] p-3 text-xs text-slate-300">
          <div className="flex items-center gap-2 font-medium text-white mb-1">
            <ShieldCheck className="h-4 w-4 text-violet-400 shrink-0" />
            <span>Contrôle humain actif</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Aucune opération financière sans validation explicite. Jamais de clé privée demandée.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          {!avatarFailed ? (
            <img
              src="/src/assets/images/avatar_analyst_1796130337568.jpg"
              alt="Profil analyste Bénin"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-9 w-9 rounded-full object-cover border border-slate-700 shrink-0"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-700 text-xs font-semibold text-white">
              AB
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">Espace Analyste</p>
            <p className="truncate text-[11px] text-slate-400">Cotonou, Bénin · UTC+1</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

export const MobileMenuTrigger: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Ouvrir le menu de navigation"
    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
  >
    <Menu className="h-5 w-5" />
  </button>
);
