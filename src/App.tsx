import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, ensureSeeded, type PlanMode } from './db/db';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { POSPage } from './pages/POSPage';
import { InventoryPage } from './pages/InventoryPage';
import { UtangPage } from './pages/UtangPage';
import { DashboardPage } from './pages/DashboardPage';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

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

  const handlePlanChange = async (mode: PlanMode) => {
    await db.settings.update('store', { planMode: mode });
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F1F5FB] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#132652] animate-pulse" />
        <p className="text-sm font-semibold text-[#132652]">
          Loading TindaCloud POS...
        </p>
      </div>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      planMode={planMode}
      onPlanChange={handlePlanChange}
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
    </AppShell>
  );
};

export default App;
