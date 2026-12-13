import React, { useEffect, useState } from 'react';
import {
  Store,
  User,
  MapPin,
  Phone,
  Crown,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Save,
  Play,
} from 'lucide-react';
import {
  db,
  MUNICIPALITIES,
  STORE_TYPES,
  type Municipality,
  type PlanMode,
  type StoreSettings,
  type StoreType,
} from '../db/db';

interface SettingsPageProps {
  storeSettings?: StoreSettings;
  planMode: PlanMode;
  onPlanChange: (mode: PlanMode) => Promise<void>;
  onViewLandingPage: () => void;
  onSwitchStore: () => void;
  onLoadDemoStore: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  storeSettings,
  planMode,
  onPlanChange,
  onViewLandingPage,
  onSwitchStore,
  onLoadDemoStore,
}) => {
  const [storeName, setStoreName] = useState(storeSettings?.storeName || '');
  const [ownerName, setOwnerName] = useState(storeSettings?.ownerName || '');
  const [storeType, setStoreType] = useState<StoreType>(
    storeSettings?.storeType || 'Sari-Sari Store'
  );
  const [municipality, setMunicipality] = useState<Municipality>(
    storeSettings?.municipality || 'Naawan'
  );
  const [storeAddress, setStoreAddress] = useState(
    storeSettings?.storeAddress || ''
  );
  const [storePhone, setStorePhone] = useState(storeSettings?.storePhone || '');
  const [assistedOnboarding, setAssistedOnboarding] = useState(
    Boolean(storeSettings?.assistedOnboarding)
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    if (!storeSettings) return;
    setStoreName(storeSettings.storeName || '');
    setOwnerName(storeSettings.ownerName || '');
    setStoreType(storeSettings.storeType || 'Sari-Sari Store');
    setMunicipality(storeSettings.municipality || 'Naawan');
    setStoreAddress(storeSettings.storeAddress || '');
    setStorePhone(storeSettings.storePhone || '');
    setAssistedOnboarding(Boolean(storeSettings.assistedOnboarding));
  }, [storeSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = storeName.trim() || 'TindaCloud Store';
    const resolvedAddress =
      storeAddress.trim() ||
      (municipality === 'Other'
        ? 'Misamis Oriental, Philippines'
        : `${municipality}, Misamis Oriental`);

    await db.settings.update('store', {
      storeName: trimmedName,
      ownerName: ownerName.trim(),
      storeType,
      municipality,
      storeAddress: resolvedAddress,
      storePhone: storePhone.trim(),
      assistedOnboarding,
    });

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleDemoReset = async () => {
    setLoadingDemo(true);
    try {
      await onLoadDemoStore();
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#132652]">
            Store Settings &amp; Subscription
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Changes automatically reflect on your Top Header and Digital Receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewLandingPage}
          className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 font-semibold text-xs sm:text-sm transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          View Landing Page / Switch Store
        </button>
      </div>

      {savedNotice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Store profile saved! Your Top Header and Digital Receipts are now updated.
        </div>
      )}

      {/* Store Profile Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-[#132652] flex items-center gap-2">
            <Store className="w-4 h-4 text-blue-600" />
            Store &amp; Owner Profile
          </h3>
          {storeSettings?.municipality && (
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-200 text-xs font-semibold">
              {storeSettings.municipality}, Misamis Oriental
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Store Name
            </label>
            <div className="relative">
              <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                required
                className="w-full pl-10 pr-4 min-h-[44px] rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Owner / Cashier Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g., Maria Santos"
                className="w-full pl-10 pr-4 min-h-[44px] rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Contact Phone
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                placeholder="0917-555-0192"
                className="w-full pl-10 pr-4 min-h-[44px] rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Store Type
            </label>
            <select
              value={storeType}
              onChange={(e) => setStoreType(e.target.value as StoreType)}
              className="w-full px-3.5 min-h-[44px] rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm font-medium"
            >
              {STORE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Municipality
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={municipality}
                onChange={(e) => {
                  const nextMun = e.target.value as Municipality;
                  setMunicipality(nextMun);
                  if (nextMun !== 'Other') {
                    setStoreAddress(`${nextMun}, Misamis Oriental`);
                  }
                }}
                className="w-full pl-10 pr-4 min-h-[44px] rounded-xl border border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm font-medium"
              >
                {MUNICIPALITIES.map((mun) => (
                  <option key={mun} value={mun}>
                    {mun === 'Other' ? 'Other Municipality' : `${mun}, Misamis Oriental`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Receipt Display Address
            </label>
            <input
              type="text"
              value={storeAddress}
              onChange={(e) => setStoreAddress(e.target.value)}
              placeholder="e.g., Poblacion, Naawan, Misamis Oriental"
              className="w-full px-3.5 min-h-[44px] rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm font-medium"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Store Profile
          </button>
        </div>
      </form>

      {/* Subscription Plan Section */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-[#132652] flex items-center gap-2">
            <Crown className="w-4 h-4 text-blue-600" />
            Active Subscription Plan
          </h3>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              planMode === 'pro'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {planMode === 'pro' ? 'Pro Plan • ₱499/mo' : 'Basic Plan • ₱299/mo'}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onPlanChange('basic')}
            className={`text-left rounded-xl p-4 border-2 transition-all ${
              planMode === 'basic'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#132652]">Basic Plan</span>
              <span className="font-extrabold text-sm text-slate-900">₱299/mo</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              Core POS sales, auto-deduct inventory, low-stock alerts, basic sales
              reports, and digital utang ledger.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onPlanChange('pro')}
            className={`text-left rounded-xl p-4 border-2 transition-all ${
              planMode === 'pro'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#132652] flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-blue-600" />
                Pro Plan
              </span>
              <span className="font-extrabold text-sm text-blue-700">₱499/mo</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              Everything in Basic + Camera Barcode/QR Scanner, Offline Sync queue,
              Analytics Charts, and Excel/JSON export.
            </p>
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-2 font-medium text-slate-700">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
            Onboarding Service:{' '}
            <strong>
              {assistedOnboarding
                ? 'Assisted Local Setup (₱500 one-time)'
                : 'Self-Setup (Free)'}
            </strong>
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            RA 10173 Privacy Policy Accepted
          </span>
        </div>
      </div>

      {/* Product Demo & Store Switcher Controls */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-[#132652]">
            Demo &amp; Store Management
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Helpful for feasibility study presentations, store switching, or resetting
            demo records.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onViewLandingPage}
            className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-blue-600" />
            View Landing Page
          </button>

          <button
            type="button"
            onClick={onSwitchStore}
            className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-blue-600" />
            Switch / Setup New Store
          </button>

          <button
            type="button"
            onClick={handleDemoReset}
            disabled={loadingDemo}
            className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm transition-colors disabled:opacity-60"
          >
            <Play className="w-4 h-4 fill-white" />
            {loadingDemo ? 'Loading Demo...' : 'Load Demo Store'}
          </button>
        </div>
      </div>
    </div>
  );
};
