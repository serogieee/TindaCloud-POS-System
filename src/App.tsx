import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, ensureSeeded, seedDemoStore, type PlanMode } from './db/db';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { POSPage } from './pages/POSPage';
import { InventoryPage } from './pages/InventoryPage';
import { UtangPage } from './pages/UtangPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingWizard } from './pages/OnboardingWizard';

type ViewMode = 'auto' | 'landing' | 'onboarding' | 'app';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('pos');
  const [viewMode, setViewMode] = useState<ViewMode>('auto');
  const [onboardingPreset, setOnboardingPreset] = useState<{
    planMode?: PlanMode;
    assistedOnboarding?: boolean;
  }>({});

  useEffect(() => {
    ensureSeeded().then(() => setReady(true));
  }, []);

  const storeSettings = useLiveQuery(() => db.settings.get('store'), []);
  const lowStockCount = useLiveQuery(
    async () => {
      const all = await db.products.toArray();
      return all.filter((p) => p.stock <= p.lowStockThreshold).length;
    },
    [],
    0
  );
  const unpaidUtangCount = useLiveQuery(
    () => db.customers.where('balance').above(0).count(),
    [],
    0
  );

  const planMode: PlanMode = storeSettings?.planMode ?? 'pro';
  const hasCompletedOnboarding = Boolean(storeSettings?.hasCompletedOnboarding);

  const handlePlanChange = async (mode: PlanMode) => {
    await db.settings.update('store', { planMode: mode });
  };

  const handleGetStarted = (preset?: {
    planMode?: PlanMode;
    assistedOnboarding?: boolean;
  }) => {
    setOnboardingPreset(preset ?? {});
    setViewMode('onboarding');
  };

  const handleLaunchDemo = async () => {
    await seedDemoStore();
    setActiveTab('pos');
    setViewMode('app');
  };

  const handleOnboardingComplete = () => {
    setActiveTab('pos');
    setViewMode('app');
  };

  if (!ready || storeSettings === undefined) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#132652] animate-pulse" />
        <p className="text-sm font-semibold text-slate-700">
          Loading TindaCloud POS...
        </p>
      </div>
    );
  }

  const resolvedView: 'landing' | 'onboarding' | 'app' =
    viewMode === 'auto'
      ? hasCompletedOnboarding
        ? 'app'
        : 'landing'
      : viewMode;

  if (resolvedView === 'landing') {
    return (
      <LandingPage
        onGetStarted={handleGetStarted}
        onLaunchDemo={handleLaunchDemo}
        hasCompletedOnboarding={hasCompletedOnboarding}
        onReturnToPOS={() => {
          setActiveTab('pos');
          setViewMode('app');
        }}
      />
    );
  }

  if (resolvedView === 'onboarding') {
    return (
      <OnboardingWizard
        initialPlanMode={onboardingPreset.planMode ?? 'pro'}
        initialAssistedOnboarding={onboardingPreset.assistedOnboarding ?? false}
        onBackToLanding={() => setViewMode('landing')}
        onLaunchDemo={handleLaunchDemo}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      planMode={planMode}
      onPlanChange={handlePlanChange}
      onViewLandingPage={() => setViewMode('landing')}
      storeSettings={storeSettings}
      lowStockCount={lowStockCount}
      unpaidUtangCount={unpaidUtangCount}
    >
      {activeTab === 'pos' && (
        <POSPage
          planMode={planMode}
          onUpgradeToPro={() => handlePlanChange('pro')}
          storeSettings={storeSettings}
        />
      )}
      {activeTab === 'inventory' && <InventoryPage planMode={planMode} />}
      {activeTab === 'utang' && <UtangPage />}
      {activeTab === 'dashboard' && (
        <DashboardPage
          planMode={planMode}
          onUpgradeToPro={() => handlePlanChange('pro')}
          storeSettings={storeSettings}
        />
      )}
      {activeTab === 'settings' && (
        <SettingsPage
          storeSettings={storeSettings}
          planMode={planMode}
          onPlanChange={handlePlanChange}
          onViewLandingPage={() => setViewMode('landing')}
          onSwitchStore={() => handleGetStarted({ planMode })}
          onLoadDemoStore={handleLaunchDemo}
        />
      )}
    </AppShell>
  );
};

export default App;
