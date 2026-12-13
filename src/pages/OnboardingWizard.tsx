import React, { useState } from 'react';
import {
  Cloud,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Store,
  User,
  MapPin,
  Crown,
  Sparkles,
  ShieldCheck,
  Package,
  Plus,
  Trash2,
  Play,
  Phone,
} from 'lucide-react';
import {
  completeStoreOnboarding,
  MUNICIPALITIES,
  PRODUCT_CATEGORIES,
  STORE_TYPES,
  type Municipality,
  type PlanMode,
  type StoreType,
} from '../db/db';

interface QuickProductDraft {
  id: number;
  name: string;
  category: string;
  sellingPrice: string;
  stock: string;
}

interface OnboardingWizardProps {
  initialPlanMode?: PlanMode;
  initialAssistedOnboarding?: boolean;
  onBackToLanding: () => void;
  onLaunchDemo: () => Promise<void>;
  onComplete: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  initialPlanMode = 'pro',
  initialAssistedOnboarding = false,
  onBackToLanding,
  onLaunchDemo,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Store & Owner Profile
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [storeType, setStoreType] = useState<StoreType>('Sari-Sari Store');
  const [municipality, setMunicipality] = useState<Municipality>('Naawan');
  const [storePhone, setStorePhone] = useState('');

  // Step 2: Plan & Onboarding Service
  const [planMode, setPlanMode] = useState<PlanMode>(initialPlanMode);
  const [assistedOnboarding, setAssistedOnboarding] = useState<boolean>(
    initialAssistedOnboarding
  );
  const [acceptedPrivacyPolicy, setAcceptedPrivacyPolicy] = useState<boolean>(false);

  // Step 3: Quick Inventory Setup
  const [inventoryMode, setInventoryMode] = useState<'sample' | 'empty'>('sample');
  const [quickProducts, setQuickProducts] = useState<QuickProductDraft[]>([
    { id: 1, name: '', category: PRODUCT_CATEGORIES[0], sellingPrice: '', stock: '20' },
  ]);

  const handleAddQuickProductRow = () => {
    if (quickProducts.length >= 3) return;
    setQuickProducts((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: '',
        category: PRODUCT_CATEGORIES[0],
        sellingPrice: '',
        stock: '20',
      },
    ]);
  };

  const handleRemoveQuickProductRow = (id: number) => {
    setQuickProducts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleQuickProductChange = (
    id: number,
    field: keyof Omit<QuickProductDraft, 'id'>,
    value: string
  ) => {
    setQuickProducts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!storeName.trim()) {
        setErrorMsg('Please enter your Store Name (e.g., Nanay\'s Sari-Sari Store).');
        return;
      }
      if (!ownerName.trim()) {
        setErrorMsg('Please enter the Owner or Cashier Name.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!acceptedPrivacyPolicy) {
        setErrorMsg(
          'Please agree to the Data Privacy Policy (RA 10173) to continue.'
        );
        return;
      }
      setStep(3);
    }
  };

  const handleComplete = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const parsedQuickProducts =
        inventoryMode === 'empty'
          ? quickProducts
              .filter((p) => p.name.trim() !== '' && Number(p.sellingPrice) > 0)
              .map((p) => ({
                name: p.name.trim(),
                category: p.category,
                sellingPrice: Number(p.sellingPrice),
                stock: Math.max(0, Number(p.stock) || 0),
                unit: 'pcs',
              }))
          : [];

      await completeStoreOnboarding({
        storeName: storeName.trim(),
        ownerName: ownerName.trim(),
        storeType,
        municipality,
        storePhone: storePhone.trim(),
        planMode,
        assistedOnboarding,
        acceptedPrivacyPolicy,
        inventoryMode,
        quickProducts: parsedQuickProducts,
      });

      onComplete();
    } catch (err) {
      console.error('Failed to complete store onboarding:', err);
      setErrorMsg('Something went wrong while saving your store setup. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const monthlyRate = planMode === 'pro' ? 499 : 299;
  const oneTimeFee = assistedOnboarding ? 500 : 0;

  const stepsMeta = [
    { num: 1 as const, title: 'Store Profile', subtitle: 'Customer Registration' },
    { num: 2 as const, title: 'Plan & Privacy', subtitle: 'Plan Selection' },
    { num: 3 as const, title: 'Inventory Setup', subtitle: 'Account Setup' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Cloud className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-sm sm:text-base text-slate-900">
              TindaCloud <span className="text-blue-600">Setup</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onLaunchDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-blue-600" />
            <span className="hidden sm:inline">Try Instant Demo</span>
            <span className="sm:hidden">Demo</span>
          </button>
        </div>
      </header>

      {/* Main Wizard Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Stepper */}
        <div className="mb-8">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {stepsMeta.map((item) => {
              const isDone = step > item.num;
              const isCurrent = step === item.num;
              return (
                <div
                  key={item.num}
                  className={`rounded-xl p-3 border transition-all ${
                    isCurrent
                      ? 'bg-white border-blue-600 shadow-xs ring-2 ring-blue-500/15'
                      : isDone
                      ? 'bg-blue-50/70 border-blue-200'
                      : 'bg-white/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        isDone
                          ? 'bg-blue-600 text-white'
                          : isCurrent
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="w-4 h-4" /> : item.num}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold truncate ${
                          isCurrent || isDone ? 'text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate hidden sm:block">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wizard Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8">
            {errorMsg && (
              <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            {/* STEP 1: Store & Owner Profile */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Step 1 of 3 • Store Registration
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    Tell us about your Tindahan
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    This information appears on your POS header, digital receipts, and
                    store settings.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Store Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="e.g., Nanay's Sari-Sari Store"
                        className="w-full pl-10 pr-4 min-h-[46px] rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Owner / Cashier Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g., Maria Santos"
                        className="w-full pl-10 pr-4 min-h-[46px] rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mobile / Contact No. (Optional)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={storePhone}
                        onChange={(e) => setStorePhone(e.target.value)}
                        placeholder="e.g., 0917-555-0192"
                        className="w-full pl-10 pr-4 min-h-[46px] rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-medium"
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
                      className="w-full px-3.5 min-h-[46px] rounded-xl border border-slate-300 bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-medium"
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
                      Municipality (Northern Mindanao)
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={municipality}
                        onChange={(e) =>
                          setMunicipality(e.target.value as Municipality)
                        }
                        className="w-full pl-10 pr-4 min-h-[46px] rounded-xl border border-slate-300 bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm font-medium"
                      >
                        {MUNICIPALITIES.map((mun) => (
                          <option key={mun} value={mun}>
                            {mun === 'Other' ? 'Other Municipality' : `${mun}, Misamis Oriental`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Subscription Plan & Onboarding Option */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Step 2 of 3 • Plan Selection
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    Choose Your Subscription Plan
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Your selection automatically configures the active plan features in
                    TindaCloud POS. You can switch anytime in Settings.
                  </p>
                </div>

                {/* Plan Radio Cards */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setPlanMode('basic')}
                    className={`text-left rounded-2xl p-5 border-2 transition-all ${
                      planMode === 'basic'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-extrabold text-slate-900">
                        Basic Plan
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          planMode === 'basic'
                            ? 'border-blue-600 bg-blue-600'
                            : 'border-slate-300'
                        }`}
                      >
                        {planMode === 'basic' && (
                          <span className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </span>
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900 mt-2">
                      ₱299
                      <span className="text-xs font-medium text-slate-500"> /mo</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      Core POS sales, automatic stock deduction, low-stock alerts, basic
                      sales reports, and digital utang ledger.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlanMode('pro')}
                    className={`relative text-left rounded-2xl p-5 border-2 transition-all ${
                      planMode === 'pro'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                      <Crown className="w-3 h-3" />
                      Most Popular
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="text-base font-extrabold text-slate-900">
                        Pro Plan
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          planMode === 'pro'
                            ? 'border-blue-600 bg-blue-600'
                            : 'border-slate-300'
                        }`}
                      >
                        {planMode === 'pro' && (
                          <span className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </span>
                    </div>
                    <p className="text-2xl font-extrabold text-blue-600 mt-2">
                      ₱499
                      <span className="text-xs font-medium text-slate-500"> /mo</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      Everything in Basic + Camera Barcode/QR Scanner, Offline Mode &amp;
                      Auto-Sync, Analytics Charts, and Excel/JSON Export.
                    </p>
                  </button>
                </div>

                {/* Optional One-Time Assisted Onboarding Toggle */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={assistedOnboarding}
                      onChange={(e) => setAssistedOnboarding(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-blue-600" />
                          Add Optional One-Time Assisted Onboarding (₱500)
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                          {assistedOnboarding ? 'Assisted (+₱500 one-time)' : 'Self-Setup (Free)'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Leave unchecked for <strong>Self-Setup (Free)</strong>. Check this
                        if you want our local team in Naawan, Initao, or Manticao to help
                        encode your initial products and orient your staff.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Summary Pill */}
                <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-blue-900">
                    Selected: {planMode === 'pro' ? 'Pro Plan' : 'Basic Plan'} (₱
                    {monthlyRate}/mo)
                    {assistedOnboarding ? ' + One-Time Assisted Setup (₱500)' : ' • Self-Setup (Free)'}
                  </span>
                  <span className="font-extrabold text-blue-600">
                    Initial Total: ₱{(monthlyRate + oneTimeFee).toLocaleString()}
                  </span>
                </div>

                {/* RA 10173 Data Privacy Policy Checkbox */}
                <div className="rounded-xl border border-slate-200 p-4 bg-white">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedPrivacyPolicy}
                      onChange={(e) => setAcceptedPrivacyPolicy(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <div className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5 mb-0.5">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        Data Privacy Policy Agreement (RA 10173) *
                      </span>
                      I agree to TindaCloud POS&apos;s Data Privacy Policy under the{' '}
                      <strong>Data Privacy Act of 2012 (RA 10173)</strong> regarding
                      the responsible storage and handling of my store profile, sales
                      records, and customer <em>utang</em> credit information.
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* STEP 3: Quick Inventory Setup */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Step 3 of 3 • Account Setup
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    Quick Inventory Setup
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Choose how you&apos;d like to start your product catalog in{' '}
                    <strong>{storeName || 'your store'}</strong>.
                  </p>
                </div>

                {/* Option A & B Cards */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setInventoryMode('sample')}
                    className={`text-left rounded-2xl p-5 border-2 transition-all ${
                      inventoryMode === 'sample'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                        <Package className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-600">
                        Recommended
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Load Sample Philippine Store Products
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      Pre-populates 14 common sari-sari &amp; mini-mart items (Lucky Me,
                      Kopiko, Coca-Cola, Silver Swan, hardware nails, etc.) so you can
                      test POS checkout right away.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInventoryMode('empty')}
                    className={`text-left rounded-2xl p-5 border-2 transition-all ${
                      inventoryMode === 'empty'
                        ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                        <Plus className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        Clean Slate
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Start with Empty Inventory
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      Begin with zero sample items, or optionally encode your first 1–3
                      products right here before opening your POS register.
                    </p>
                  </button>
                </div>

                {/* Optional Quick-Add First 3 Products */}
                {inventoryMode === 'empty' && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">
                          Quick-Add Your First Products (Optional, up to 3)
                        </h4>
                        <p className="text-xs text-slate-500">
                          Leave blank to start completely empty and add items later in
                          Inventory.
                        </p>
                      </div>
                      {quickProducts.length < 3 && (
                        <button
                          type="button"
                          onClick={handleAddQuickProductRow}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-blue-600 text-xs font-semibold text-slate-700"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Row
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {quickProducts.map((row, idx) => (
                        <div
                          key={row.id}
                          className="grid grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-slate-200"
                        >
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) =>
                              handleQuickProductChange(row.id, 'name', e.target.value)
                            }
                            placeholder={`Product #${idx + 1} name`}
                            className="col-span-12 sm:col-span-5 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:border-blue-600 outline-none"
                          />
                          <select
                            value={row.category}
                            onChange={(e) =>
                              handleQuickProductChange(row.id, 'category', e.target.value)
                            }
                            className="col-span-6 sm:col-span-3 px-2 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:border-blue-600 outline-none"
                          >
                            {PRODUCT_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min="1"
                            step="0.5"
                            value={row.sellingPrice}
                            onChange={(e) =>
                              handleQuickProductChange(
                                row.id,
                                'sellingPrice',
                                e.target.value
                              )
                            }
                            placeholder="Price (₱)"
                            className="col-span-3 sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-200 text-xs focus:border-blue-600 outline-none"
                          />
                          <div className="col-span-3 sm:col-span-2 flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              value={row.stock}
                              onChange={(e) =>
                                handleQuickProductChange(row.id, 'stock', e.target.value)
                              }
                              placeholder="Qty"
                              className="w-full px-2 py-2 rounded-lg border border-slate-200 text-xs focus:border-blue-600 outline-none"
                            />
                            {quickProducts.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveQuickProductRow(row.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600"
                                title="Remove row"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Navigation Buttons */}
          <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep((s) => (s === 3 ? 2 : 1));
                }}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-sm transition-colors"
              >
                Cancel
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-2 px-6 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition-colors"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleComplete}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition-colors disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Setting up Store...' : 'Complete Setup & Open POS'}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
