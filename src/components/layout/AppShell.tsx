import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  BookOpen,
  Download,
  Wifi,
  WifiOff,
  Cloud,
  RefreshCw,
  Crown,
  CheckCircle2,
  Share,
  X,
  Bell,
  UserCircle2,
  Settings,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import type { PlanMode, StoreSettings } from '../../db/db';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { useOnlineSync } from '../../hooks/useOnlineSync';

export type NavTab = 'dashboard' | 'pos' | 'inventory' | 'utang' | 'settings';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  planMode: PlanMode;
  onPlanChange: (mode: PlanMode) => void;
  onViewLandingPage: () => void;
  storeSettings?: StoreSettings;
  lowStockCount: number;
  unpaidUtangCount: number;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onTabChange,
  planMode,
  onPlanChange,
  onViewLandingPage,
  storeSettings,
  lowStockCount,
  unpaidUtangCount,
  children,
}) => {
  const isPro = planMode === 'pro';
  const install = useInstallPrompt();
  const sync = useOnlineSync(isPro);
  const [showInstallHint, setShowInstallHint] = useState(false);

  const navItems: Array<{
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeColor?: string;
  }> = [
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'Point of Sale', shortLabel: 'POS', icon: ShoppingCart },
    {
      id: 'inventory',
      label: 'Inventory',
      shortLabel: 'Inventory',
      icon: Package,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeColor: 'bg-amber-400 text-slate-900',
    },
    {
      id: 'utang',
      label: 'Utang Ledger',
      shortLabel: 'Utang',
      icon: BookOpen,
      badge: unpaidUtangCount > 0 ? unpaidUtangCount : undefined,
      badgeColor: 'bg-rose-500 text-white',
    },
    {
      id: 'settings',
      label: 'Settings',
      shortLabel: 'Settings',
      icon: Settings,
    },
  ];

  const handleInstallClick = async () => {
    if (install.canInstall) {
      await install.promptInstall();
    } else if (!install.isInstalled) {
      setShowInstallHint(true);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F1F5FB] text-slate-900">
      {/* Desktop Deep Navy Sidebar (lg and up) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#132652] text-slate-100 border-r border-[#1E366D] z-30 shadow-lg">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 h-16 border-b border-white/10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center shadow-md shrink-0">
            <Cloud className="w-5 h-5 text-white fill-white/20" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-extrabold tracking-tight text-white truncate">
              TindaCloud <span className="font-semibold text-blue-300">POS</span>
            </h1>
            <p className="text-[11px] text-blue-200/75 truncate">
              {storeSettings?.storeName || 'Sari-Sari Store'}
              {storeSettings?.municipality ? ` • ${storeSettings.municipality}` : ''}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3.5 min-h-[46px] rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-950/40'
                    : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                      isActive ? 'bg-white/25 text-white' : item.badgeColor
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Plan Card in Sidebar Footer */}
        <div className="p-4 border-t border-white/10">
          <div
            className={`rounded-xl p-3.5 border ${
              isPro
                ? 'bg-blue-600/20 border-blue-400/30'
                : 'bg-white/5 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                {isPro ? 'Pro Plan' : 'Basic Plan'}
              </span>
              <span className="text-xs font-bold text-white">
                {isPro ? '₱499/mo' : '₱299/mo'}
              </span>
            </div>
            <p className="text-[11px] text-blue-100/70 leading-relaxed">
              {isPro
                ? 'Barcode Scanner, Cloud Sync Queue, Charts & Excel Export active.'
                : 'Core POS, Inventory & Utang Ledger active. Switch to Pro anytime.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onViewLandingPage}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-200 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Landing Page / Switch Store
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Clean Light Blue/White Top Header Bar */}
        <header className="sticky top-0 z-20 bg-[#F8FAFF]/95 backdrop-blur border-b border-blue-100 px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Mobile Brand */}
          <div className="flex items-center gap-2.5 lg:hidden min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#132652] flex items-center justify-center shrink-0 shadow-xs">
              <Cloud className="w-4 h-4 text-blue-300" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-sm text-[#132652] block leading-tight truncate">
                TindaCloud POS
              </span>
              <span className="text-[11px] text-slate-500 block leading-tight truncate">
                {storeSettings?.storeName || 'Sari-Sari Store'}
                {storeSettings?.municipality ? ` • ${storeSettings.municipality}` : ''}
              </span>
            </div>
          </div>

          {/* Desktop Store & Alerts Indicator */}
          <div className="hidden lg:flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-[#132652] min-w-0">
              <UserCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate max-w-[200px]">
                {storeSettings?.storeName || 'Sari-Sari Store'}
              </span>
              {storeSettings?.municipality && (
                <span className="inline-flex items-center gap-1 pl-2 border-l border-blue-200 text-blue-600 font-semibold shrink-0">
                  <MapPin className="w-3 h-3" />
                  {storeSettings.municipality}
                </span>
              )}
            </div>
            {lowStockCount > 0 && (
              <button
                type="button"
                onClick={() => onTabChange('inventory')}
                className="relative p-2 rounded-xl text-slate-500 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                title={`${lowStockCount} low-stock alert(s)`}
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />
              </button>
            )}
          </div>

          {/* Right Status Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Plan Switcher Pill */}
            <div
              className="flex items-center bg-[#EAF1FB] p-1 rounded-xl border border-blue-200/70"
              role="group"
              aria-label="Subscription Plan Mode"
            >
              <button
                type="button"
                onClick={() => onPlanChange('basic')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all min-h-[34px] ${
                  !isPro
                    ? 'bg-white text-[#132652] shadow-xs'
                    : 'text-slate-600 hover:text-[#132652]'
                }`}
              >
                Basic <span className="hidden sm:inline">₱299</span>
              </button>
              <button
                type="button"
                onClick={() => onPlanChange('pro')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all min-h-[34px] flex items-center gap-1 ${
                  isPro
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#132652]'
                }`}
              >
                <Crown className="w-3 h-3" />
                Pro <span className="hidden sm:inline">₱499</span>
              </button>
            </div>

            {/* Offline / Sync Status Badge */}
            {isPro ? (
              <button
                type="button"
                onClick={sync.syncNow}
                disabled={!sync.isOnline || sync.isSyncing}
                title={
                  sync.isOnline
                    ? sync.pendingCount > 0
                      ? `${sync.pendingCount} sale(s) queued — click to sync`
                      : 'All records synced to cloud'
                    : 'Offline mode — data saved locally'
                }
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border min-h-[38px] transition-colors ${
                  !sync.isOnline
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : sync.pendingCount > 0
                    ? 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {!sync.isOnline ? (
                  <>
                    <WifiOff className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Offline</span>
                  </>
                ) : sync.isSyncing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span className="hidden sm:inline">Syncing...</span>
                  </>
                ) : sync.pendingCount > 0 ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Sync</span>
                    <span className="px-1.5 bg-blue-600 text-white rounded-full text-[10px]">
                      {sync.pendingCount}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Synced</span>
                  </>
                )}
              </button>
            ) : (
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border min-h-[38px] ${
                  sync.isOnline
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {sync.isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Offline</span>
                  </>
                )}
              </div>
            )}

            {/* Install App Button */}
            {install.isInstalled ? (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 min-h-[38px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Installed
              </span>
            ) : (
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs min-h-[38px] transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-20 lg:pb-6">{children}</main>
      </div>

      {/* Mobile Bottom Navigation (< lg) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#132652] border-t border-white/10 shadow-[0_-4px_14px_rgba(19,38,82,0.2)]">
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-white' : 'text-blue-200/65 hover:text-white'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-5 h-0.5 bg-blue-400 rounded-b-full" />
                )}
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 px-1.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full text-[10px] font-bold ${item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* iOS / Desktop Install Guide Modal */}
      {(install.showIOSGuide || showInstallHint) && (
        <div className="fixed inset-0 z-50 bg-[#0D1B3E]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-5 border border-blue-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#132652] flex items-center gap-2">
                <Download className="w-5 h-5 text-blue-600" />
                Install TindaCloud POS
              </h3>
              <button
                type="button"
                onClick={() => {
                  install.setShowIOSGuide(false);
                  setShowInstallHint(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {install.isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Tap the <Share className="w-4 h-4 inline text-blue-600" />{' '}
                    <strong>Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> to launch TindaCloud full-screen &amp; offline.
                  </span>
                </li>
              </ol>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                On Desktop Chrome/Edge or Android, click the{' '}
                <strong>Install icon</strong> in the browser address bar (or open
                browser menu → <strong>Install TindaCloud POS</strong>) to run as
                a standalone offline app.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                install.setShowIOSGuide(false);
                setShowInstallHint(false);
              }}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
