import React, { useState } from 'react';
import {
  Cloud,
  ArrowRight,
  Play,
  Download,
  CheckCircle2,
  Receipt,
  BellRing,
  BookOpen,
  Sparkles,
  MapPin,
  Clock,
  ShieldCheck,
  Crown,
  Share,
  X,
  Store,
  Smartphone,
  WifiOff,
  BarChart3,
  ScanBarcode,
  FileSpreadsheet,
  Users,
} from 'lucide-react';
import type { PlanMode } from '../db/db';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

interface LandingPageProps {
  onGetStarted: (preset?: { planMode?: PlanMode; assistedOnboarding?: boolean }) => void;
  onLaunchDemo: () => Promise<void>;
  hasCompletedOnboarding?: boolean;
  onReturnToPOS?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onLaunchDemo,
  hasCompletedOnboarding,
  onReturnToPOS,
}) => {
  const install = useInstallPrompt();
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [launchingDemo, setLaunchingDemo] = useState(false);

  const handleInstallClick = async () => {
    if (install.canInstall) {
      await install.promptInstall();
    } else if (!install.isInstalled) {
      setShowInstallHint(true);
    }
  };

  const handleDemoClick = async () => {
    setLaunchingDemo(true);
    try {
      await onLaunchDemo();
    } finally {
      setLaunchingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5FB] text-slate-900 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-[#132652] flex items-center justify-center shadow-sm shrink-0">
              <Cloud className="w-5 h-5 text-white fill-white/20" />
            </div>
            <div className="min-w-0">
              <span className="text-base font-extrabold tracking-tight text-[#132652] block leading-none">
                TindaCloud <span className="text-blue-600">POS</span>
              </span>
              <span className="text-[11px] text-slate-500 font-medium hidden sm:block">
                Northern Mindanao MSME Retail Cloud
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">
              Pricing
            </a>
            <a href="#support" className="hover:text-blue-600 transition-colors">
              Local Support
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {hasCompletedOnboarding && onReturnToPOS && (
              <button
                type="button"
                onClick={onReturnToPOS}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                Open My POS
              </button>
            )}
            {!install.isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#132652] bg-[#EAF1FB] hover:bg-blue-100 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={() => onGetStarted()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EAF1FB]/90 via-white to-[#F1F5FB] border-b border-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                Built for Naawan, Initao, Manticao &amp; Northern Mindanao MSMEs
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#132652] leading-[1.12]">
                Modernizing Local Retail,{' '}
                <span className="text-blue-600">One Tindahan at a Time.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Affordable, mobile-friendly cloud Point-of-Sale, automatic inventory
                monitoring, and digital utang management built for sari-sari stores,
                mini-marts, and hardware shops in Northern Mindanao.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onGetStarted()}
                  className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base shadow-md shadow-blue-900/15 transition-all"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleDemoClick}
                  disabled={launchingDemo}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl bg-white hover:bg-blue-50 text-[#132652] font-semibold text-sm sm:text-base border border-blue-200 shadow-xs transition-all disabled:opacity-60"
                >
                  <Play className="w-4 h-4 text-blue-600 fill-blue-600" />
                  {launchingDemo ? 'Loading Demo...' : 'Launch Live Demo'}
                </button>

                {install.isInstalled ? (
                  <span className="inline-flex items-center gap-1.5 px-4 min-h-[48px] rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs sm:text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    App Installed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="inline-flex items-center justify-center gap-2 px-4 min-h-[48px] rounded-xl bg-[#132652] hover:bg-[#192F64] text-white font-semibold text-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Install App
                  </button>
                )}
              </div>

              {/* Trust Strip */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-blue-600" />
                  Works on Android, iOS &amp; Desktop
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <WifiOff className="w-4 h-4 text-blue-600" />
                  Offline-Ready PWA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  RA 10173 Privacy Compliant
                </span>
              </div>
            </div>

            {/* Right Visual Mockup Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-2xl border border-blue-100 shadow-xl shadow-blue-950/10 overflow-hidden">
                <div className="bg-[#132652] px-5 py-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/30 flex items-center justify-center">
                      <Store className="w-4 h-4 text-blue-200" />
                    </div>
                    <div>
                      <p className="text-sm font-bold leading-tight">
                        Nanay&apos;s Sari-Sari Store
                      </p>
                      <p className="text-[11px] text-blue-200/90">
                        Poblacion, Naawan • Pro Plan
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/30 text-blue-100 text-[11px] font-semibold">
                    Live Sync
                  </span>
                </div>

                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-blue-50/80 border border-blue-100 p-3.5">
                      <p className="text-[11px] font-semibold text-blue-800 uppercase tracking-wide">
                        Today&apos;s Sales
                      </p>
                      <p className="text-xl font-extrabold text-[#132652] mt-1">
                        ₱4,865.00
                      </p>
                      <p className="text-[11px] text-blue-600 font-medium mt-0.5">
                        +18% vs. kahapon
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                        Active Utang
                      </p>
                      <p className="text-xl font-extrabold text-[#132652] mt-1">
                        ₱1,465.00
                      </p>
                      <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                        3 suki accounts
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                    <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-800">
                          Lucky Me! Pancit Canton x6
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Cash • Auto-deducted from stock
                        </p>
                      </div>
                      <span className="font-bold text-blue-700">₱96.00</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-800">
                          Coca-Cola 1.5L x2
                        </p>
                        <p className="text-[11px] text-slate-500">
                          GCash • Digital receipt issued
                        </p>
                      </div>
                      <span className="font-bold text-blue-700">₱140.00</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-amber-50/50">
                      <div className="flex items-center gap-2">
                        <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
                        <p className="font-semibold text-amber-900">
                          Low Stock: Datu Puti Vinegar (4 left)
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase text-amber-700">
                        Alert
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Problems Solved (3-Card Grid) */}
      <section id="features" className="py-14 sm:py-16 bg-white border-b border-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Built for Everyday Tindahan Operations
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#132652] mt-2">
              Say Goodbye to Paper Lists &amp; Missing Stocks
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Designed specifically for Filipino store owners who need fast checkout,
              clear profit tracking, and stress-free suki credit monitoring.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="rounded-2xl bg-[#F8FAFF] border border-blue-100 p-6 hover:border-blue-300 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <Receipt className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#132652]">
                No More Manual Notebooks
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Fast sales recording with digital receipts. Accept Cash, GCash/Maya,
                or Utang in seconds with automatic change computation.
              </p>
            </div>

            {/* Card 2 */}
            <div className="rounded-2xl bg-[#F8FAFF] border border-blue-100 p-6 hover:border-blue-300 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <BellRing className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#132652]">
                Smart Stock Alerts
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Automatic inventory deduction and low-stock notifications so you know
                what to restock before best-selling items run out.
              </p>
            </div>

            {/* Card 3 */}
            <div className="rounded-2xl bg-[#F8FAFF] border border-blue-100 p-6 hover:border-blue-300 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#132652]">
                Digital Utang Ledger
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Track suki credit limits, balances, and partial payments accurately
                with itemized history—no more lost or smudged lista.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent MSME Pricing Section */}
      <section id="pricing" className="py-14 sm:py-16 bg-[#F1F5FB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Transparent MSME Pricing
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#132652] mt-2">
              Simple Monthly Plans for Local Stores
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              No expensive POS hardware required. Start on your existing smartphone,
              tablet, or laptop and upgrade anytime.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Basic Plan */}
            <div className="rounded-2xl bg-white border border-blue-100 p-6 sm:p-7 flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-extrabold text-[#132652]">Basic Plan</h3>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                    Starter MSME
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Essential daily sales, stock monitoring, and digital utang tracking.
                </p>

                <div className="mt-5 pb-5 border-b border-slate-100 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#132652]">₱299</span>
                  <span className="text-sm font-medium text-slate-500">/ month</span>
                </div>

                <ul className="mt-5 space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Core POS sales recording &amp; digital receipts</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Automatic inventory deduction per sale</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Low-stock alerts &amp; inventory management</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Basic daily sales &amp; profit reports</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Digital <em>utang</em> ledger with partial payments</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onGetStarted({ planMode: 'basic' })}
                className="mt-7 w-full min-h-[46px] rounded-xl border-2 border-blue-600 text-blue-700 hover:bg-blue-50 font-bold text-sm transition-colors"
              >
                Get Started with Basic
              </button>
            </div>

            {/* Pro Plan */}
            <div className="relative rounded-2xl bg-white border-2 border-blue-600 p-6 sm:p-7 flex flex-col justify-between shadow-lg shadow-blue-900/10">
              <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-bold shadow-sm">
                <Crown className="w-3.5 h-3.5" />
                Most Popular
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-extrabold text-[#132652]">Pro Plan</h3>
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                    Full Cloud Suite
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Built for busy sari-sari stores, mini-marts, and hardware shops.
                </p>

                <div className="mt-5 pb-5 border-b border-slate-100 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-blue-600">₱499</span>
                  <span className="text-sm font-medium text-slate-500">/ month</span>
                </div>

                <ul className="mt-5 space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span className="font-semibold text-[#132652]">
                      Everything in Basic Plan, plus:
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ScanBarcode className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Camera Barcode / QR Scanner right from your phone</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <WifiOff className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Offline Mode &amp; Automatic Cloud Sync queue</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BarChart3 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>Advanced 7-day revenue &amp; profit analytics charts</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>One-click Excel (.xlsx) &amp; JSON backup export</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onGetStarted({ planMode: 'pro' })}
                className="mt-7 w-full min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition-colors"
              >
                Get Started with Pro
              </button>
            </div>
          </div>

          {/* Optional One-Time Onboarding Service Add-on Banner */}
          <div className="max-w-4xl mx-auto mt-8">
            <div className="rounded-2xl bg-gradient-to-r from-[#132652] to-blue-700 text-white p-6 sm:p-7 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-blue-100 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Optional One-Time Onboarding Service — ₱500
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold">
                  Need help encoding your store&apos;s initial products?
                </h3>
                <p className="text-sm text-blue-100/90 leading-relaxed">
                  Avail our personalized local setup &amp; orientation in{' '}
                  <strong>Naawan, Initao, and Manticao!</strong> Our team will help
                  encode your starting inventory, configure pricing, and train your
                  cashiers on-site.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGetStarted({ planMode: 'pro', assistedOnboarding: true })}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-xl bg-white text-[#132652] hover:bg-blue-50 font-bold text-sm shadow-xs transition-colors"
              >
                <Users className="w-4 h-4 text-blue-600" />
                Add Assisted Setup
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="support" className="bg-[#0D1B3E] text-blue-100/80 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                  <Cloud className="w-4 h-4 text-white" />
                </div>
                <span className="text-base font-extrabold text-white">
                  TindaCloud <span className="text-blue-300">POS</span>
                </span>
              </div>
              <p className="text-sm text-blue-200/75 leading-relaxed">
                Cloud-based Point-of-Sale, inventory monitoring, and digital utang
                ledger crafted for local MSMEs in Northern Mindanao.
              </p>
              <div className="space-y-1.5 text-xs text-blue-200/75 pt-1">
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>TindaCloud POS • Poblacion, Naawan, Misamis Oriental</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Support Hours: Mon–Sat, 8:00 AM – 5:00 PM</span>
                </p>
              </div>
            </div>

            <div className="md:col-span-7">
              <div className="rounded-xl bg-[#132652] border border-white/10 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-blue-300 font-bold text-xs uppercase tracking-wider mb-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  Data Privacy Notice (RA 10173 Compliant)
                </div>
                <p className="text-xs text-blue-100/80 leading-relaxed">
                  TindaCloud POS respects your privacy under the{' '}
                  <strong>Philippine Data Privacy Act of 2012 (Republic Act No. 10173)</strong>.
                  All store inventory, sales transactions, and suki customer credit
                  (<em>utang</em>) records are stored securely on your device and used
                  solely for your store&apos;s operations. You retain full ownership
                  and control to export or delete your records at any time.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-blue-200/60">
            <p>© {new Date().getFullYear()} TindaCloud POS. All rights reserved.</p>
            <p>Serving Naawan • Initao • Manticao, Misamis Oriental</p>
          </div>
        </div>
      </footer>

      {/* Install Guide Modal */}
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
