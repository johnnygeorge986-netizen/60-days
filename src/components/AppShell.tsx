import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  Target,
  UserCircle2,
  X,
} from 'lucide-react';
import { NavTab, ThemeMode, UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { useOnlineStatus } from '../hooks/usePWA';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  profile: UserProfile;
  unreadNotifications: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Tableau de bord', shortLabel: 'Accueil', icon: LayoutDashboard },
  { id: 'planning', label: 'Mon planning', shortLabel: 'Planning', icon: Clock },
  { id: 'calendar', label: 'Calendrier', shortLabel: 'Calendrier', icon: CalendarDays },
  { id: 'stats', label: 'Statistiques', shortLabel: 'Stats', icon: BarChart3 },
  { id: 'journal', label: 'Mon journal', shortLabel: 'Journal', icon: BookOpen },
];

const SECONDARY_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'goals', label: 'Configurer mes objectifs', icon: Target },
  { id: 'notifications', label: 'Mes notifications', icon: Bell },
  { id: 'account', label: 'Mon compte', icon: UserCircle2 },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  profile,
  unreadNotifications,
  theme,
  onToggleTheme,
  onLogout,
  children,
}) => {
  const isOnline = useOnlineStatus();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const initials = (profile.displayName || profile.email || '60')
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentLabel =
    NAV_ITEMS.find((n) => n.id === activeTab)?.label ??
    SECONDARY_ITEMS.find((n) => n.id === activeTab)?.label ??
    '60 DAYS';

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F6] dark:bg-[#09090B] text-neutral-950 dark:text-neutral-100">
      {/* Desktop Obsidian Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-68 bg-[#0A0A0A] text-white border-r border-neutral-800/80 shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-neutral-800/80">
          <img src="/icon.svg" alt="60 DAYS" className="w-8 h-8 rounded-lg shrink-0" />
          <span className="font-display font-bold text-lg tracking-tight whitespace-nowrap">
            60 DAYS
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Navigation principale">
          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-neutral-500">Programme</p>
            <div className="space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#16A34A] text-white'
                        : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-neutral-500">Espace personnel</p>
            <div className="space-y-0.5">
              {SECONDARY_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#16A34A] text-white'
                        : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadNotifications > 0 && (
                      <span className="text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-white/15 text-white">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-neutral-800/80 space-y-3">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-neutral-800 text-[#22C55E] font-display font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{profile.displayName}</p>
              <p className="text-xs text-neutral-400 truncate font-mono">{profile.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-neutral-800 text-xs font-medium text-neutral-300 hover:bg-neutral-900 hover:text-white transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar (<= 52px on mobile to honor 15% sticky cap with bottom nav) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#111214]/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-base lg:text-lg tracking-tight truncate">
              {currentLabel}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleSelect('notifications')}
              aria-label="Mes notifications"
              className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#16A34A] text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Offline Banner */}
        {!isOnline && (
          <div
            role="status"
            className="fixed bottom-20 lg:bottom-4 left-4 z-50 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-medium shadow-lg"
          >
            Hors ligne — les données en cache sont affichées.
          </div>
        )}

        {/* Mobile Bottom Tab Bar (60px height => 52 + 60 = 112px <= 15% of 844px) */}
        <nav
          aria-label="Navigation mobile"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-5 items-center"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition cursor-pointer ${
                  active ? 'text-[#16A34A]' : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0A0A0A] text-white h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2.5">
                <img src="/icon.svg" alt="60 DAYS" className="w-7 h-7 rounded-md" />
                <span className="font-display font-bold text-base">60 DAYS</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fermer le menu"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5">
              <div className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium cursor-pointer ${
                        active ? 'bg-[#16A34A] text-white' : 'text-neutral-300 hover:bg-neutral-900'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <div className="pt-3 border-t border-neutral-800 space-y-1">
                {SECONDARY_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[44px] flex items-center justify-between px-3 rounded-xl text-sm font-medium cursor-pointer ${
                        active ? 'bg-[#16A34A] text-white' : 'text-neutral-300 hover:bg-neutral-900'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.id === 'notifications' && unreadNotifications > 0 && (
                        <span className="text-xs font-mono tabular-nums">{unreadNotifications}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800 space-y-3">
              <div className="text-xs">
                <p className="font-medium text-white truncate">{profile.displayName}</p>
                <p className="text-neutral-400 truncate font-mono">{profile.email}</p>
              </div>
              <button
                type="button"
                onClick={() => { setDrawerOpen(false); onLogout(); }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-neutral-800 text-sm text-neutral-300 hover:bg-neutral-900 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Déconnexion
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
