import React, { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import * as XLSX from 'xlsx';
import {
  TrendingUp,
  Receipt,
  AlertTriangle,
  BookOpen,
  FileSpreadsheet,
  Download,
  Upload,
  Crown,
  Lock,
  DollarSign,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { db, type PlanMode, type Sale, type StoreSettings } from '../db/db';
import { formatDateTime, formatPeso, formatShortPeso } from '../utils/format';
import { ReceiptModal } from '../components/modals/ReceiptModal';

interface DashboardPageProps {
  planMode: PlanMode;
  onUpgradeToPro: () => void;
  storeSettings?: StoreSettings;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  planMode,
  onUpgradeToPro,
  storeSettings,
}) => {
  const isPro = planMode === 'pro';
  const sales = useLiveQuery(
    () => db.sales.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );
  const products = useLiveQuery(() => db.products.toArray(), [], []);
  const customers = useLiveQuery(() => db.customers.toArray(), [], []);

  const [viewingSale, setViewingSale] = useState<Sale | null>(null);
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 3500);
  };

  // KPI Metrics
  const kpis = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayTs = startOfToday.getTime();

    const todaySalesList = sales.filter((s) => s.createdAt >= todayTs);
    const todayRevenue = todaySalesList.reduce((sum, s) => sum + s.total, 0);
    const todayProfit = todaySalesList.reduce(
      (sum, s) => sum + (s.total - s.totalCost),
      0
    );
    const totalTxCount = todaySalesList.length;
    const lowStockAlerts = products.filter(
      (p) => p.stock <= p.lowStockThreshold
    ).length;
    const totalUnpaidUtang = customers.reduce((sum, c) => sum + c.balance, 0);

    return {
      todayRevenue,
      todayProfit,
      totalTxCount,
      lowStockAlerts,
      totalUnpaidUtang,
    };
  }, [sales, products, customers]);

  // 7-Day Revenue & Profit Chart Data
  const chartData = useMemo(() => {
    const days: Array<{
      dateKey: string;
      label: string;
      sales: number;
      profit: number;
    }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
      });
      days.push({ dateKey, label, sales: 0, profit: 0 });
    }

    const map = new Map(days.map((d) => [d.dateKey, d]));
    for (const s of sales) {
      const key = new Date(s.createdAt).toISOString().split('T')[0];
      const bucket = map.get(key);
      if (bucket) {
        bucket.sales += s.total;
        bucket.profit += Math.max(0, s.total - s.totalCost);
      }
    }
    return days;
  }, [sales]);

  // Top-Selling Products
  const topProducts = useMemo(() => {
    const tally = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();
    for (const sale of sales) {
      for (const item of sale.items) {
        const prev = tally.get(item.name) || {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        prev.qty += item.qty;
        prev.revenue += item.subtotal;
        tally.set(item.name, prev);
      }
    }
    return Array.from(tally.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [sales]);

  // Export to Excel (.xlsx)
  const handleExportExcel = async () => {
    const wb = XLSX.utils.book_new();

    const salesRows = sales.map((s) => ({
      ReceiptNo: s.receiptNo,
      Date: formatDateTime(s.createdAt),
      PaymentMethod: s.paymentMethod,
      Customer: s.customerName || 'Walk-in',
      ItemsCount: s.items.reduce((acc, i) => acc + i.qty, 0),
      TotalPHP: s.total,
      EstProfitPHP: Number((s.total - s.totalCost).toFixed(2)),
      SyncStatus: s.synced ? 'Synced' : 'Pending',
    }));
    const wsSales = XLSX.utils.json_to_sheet(salesRows);
    XLSX.utils.book_append_sheet(wb, wsSales, 'Sales');

    const prodRows = products.map((p) => ({
      SKU: p.sku,
      Barcode: p.barcode,
      Name: p.name,
      Category: p.category,
      CostPricePHP: p.costPrice,
      SellingPricePHP: p.sellingPrice,
      Stock: p.stock,
      Unit: p.unit,
      LowStockAlert: p.lowStockThreshold,
    }));
    const wsProd = XLSX.utils.json_to_sheet(prodRows);
    XLSX.utils.book_append_sheet(wb, wsProd, 'Inventory');

    const custRows = customers.map((c) => ({
      Name: c.name,
      Phone: c.phone,
      Address: c.address || '',
      CreditLimitPHP: c.creditLimit,
      UnpaidBalancePHP: c.balance,
      DueDate: c.dueDate || '',
    }));
    const wsUtang = XLSX.utils.json_to_sheet(custRows);
    XLSX.utils.book_append_sheet(wb, wsUtang, 'Utang Ledger');

    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `TindaCloud_Report_${dateStr}.xlsx`);
    notify('Excel report downloaded successfully.');
  };

  // Export Full JSON Backup
  const handleExportBackup = async () => {
    const [allProducts, allSales, allCustomers, allUtang, allSettings] =
      await Promise.all([
        db.products.toArray(),
        db.sales.toArray(),
        db.customers.toArray(),
        db.utangTransactions.toArray(),
        db.settings.toArray(),
      ]);

    const payload = {
      app: 'TindaCloud POS',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        products: allProducts,
        sales: allSales,
        customers: allCustomers,
        utangTransactions: allUtang,
        settings: allSettings,
      },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TindaCloud_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Full JSON backup exported.');
  };

  // Restore Full JSON Backup
  const handleRestoreBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const data = parsed?.data;
      if (!data || !Array.isArray(data.products)) {
        throw new Error('Invalid TindaCloud backup file.');
      }
      await db.transaction(
        'rw',
        [db.products, db.sales, db.customers, db.utangTransactions, db.settings],
        async () => {
          await db.products.clear();
          await db.sales.clear();
          await db.customers.clear();
          await db.utangTransactions.clear();
          await db.products.bulkAdd(data.products);
          if (Array.isArray(data.sales)) await db.sales.bulkAdd(data.sales);
          if (Array.isArray(data.customers)) {
            await db.customers.bulkAdd(data.customers);
          }
          if (Array.isArray(data.utangTransactions)) {
            await db.utangTransactions.bulkAdd(data.utangTransactions);
          }
          if (Array.isArray(data.settings)) {
            await db.settings.bulkPut(data.settings);
          }
        }
      );
      notify('Backup restored successfully!');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Failed to restore JSON backup.'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header + Export Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#132652]">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Real-time Philippine Peso (₱) sales, profit estimates, and offline
            backup tools
          </p>
        </div>

        {/* Pro Export & Backup Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!isPro}
            onClick={handleExportExcel}
            className={`min-h-[44px] px-3.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors ${
              isPro
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isPro ? (
              <FileSpreadsheet className="w-4 h-4" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            Export Excel (.xlsx)
          </button>

          <button
            type="button"
            disabled={!isPro}
            onClick={handleExportBackup}
            className={`min-h-[44px] px-3.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 border transition-colors ${
              isPro
                ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4" />
            JSON Backup
          </button>

          <button
            type="button"
            disabled={!isPro}
            onClick={() => restoreInputRef.current?.click()}
            className={`min-h-[44px] px-3.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 border transition-colors ${
              isPro
                ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Upload className="w-4 h-4" />
            Restore
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json"
            onChange={handleRestoreBackup}
            className="hidden"
          />
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-blue-600" />
          {statusMsg}
        </div>
      )}

      {/* 5 KPI Cards (Soft Ice-Blue Theme Matching Mockup) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Today&apos;s Sales
            </span>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#132652] mt-1.5">
            {formatPeso(kpis.todayRevenue)}
          </p>
        </div>

        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Est. Profit Today
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1.5">
            {formatPeso(kpis.todayProfit)}
          </p>
        </div>

        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Transactions
            </span>
            <Receipt className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#132652] mt-1.5">
            {kpis.totalTxCount}
          </p>
        </div>

        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">
              Low-Stock Alerts
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-amber-700 mt-1.5">
            {kpis.lowStockAlerts}
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">
              Unpaid Utang
            </span>
            <BookOpen className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-rose-700 mt-1.5">
            {formatPeso(kpis.totalUnpaidUtang)}
          </p>
        </div>
      </div>

      {/* Analytics Section (Pro vs Basic Gate) */}
      {isPro ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 7-Day Sales Overview Chart (Area + Bar Toggle) */}
          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-blue-100 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#132652]">
                  Sales Overview (7 Days)
                </h2>
                <p className="text-xs text-slate-500">
                  Daily revenue &amp; estimated profit across Cash, GCash/Maya, and Utang
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex bg-[#EAF1FB] p-0.5 rounded-lg border border-blue-200/70">
                  <button
                    type="button"
                    onClick={() => setChartType('area')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                      chartType === 'area'
                        ? 'bg-blue-600 text-white'
                        : 'text-[#132652]'
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('bar')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                      chartType === 'bar'
                        ? 'bg-blue-600 text-white'
                        : 'text-[#132652]'
                    }`}
                  >
                    Bar Report
                  </button>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  Pro
                </span>
              </div>
            </div>
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'area' ? (
                  <AreaChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="salesBlueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <YAxis
                      tickFormatter={(v) => formatShortPeso(Number(v))}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        formatPeso(value),
                        name === 'sales' ? 'Revenue' : 'Est. Profit',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#BFDBFE',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="sales"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fill="url(#salesBlueFill)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <YAxis
                      tickFormatter={(v) => formatShortPeso(Number(v))}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        formatPeso(value),
                        name === 'sales' ? 'Revenue' : 'Est. Profit',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#BFDBFE',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="sales"
                      name="sales"
                      fill="#2563EB"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="profit"
                      name="profit"
                      fill="#60A5FA"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top-Selling Products */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-blue-100 shadow-xs">
            <h2 className="text-base font-bold text-[#132652] mb-1">
              Top Selling Items
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Ranked by total sales revenue
            </p>
            <div className="space-y-3">
              {topProducts.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 pb-2.5 border-b border-blue-50 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-[#EAF1FB] text-blue-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#132652] truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.qty} sold
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-blue-700 shrink-0">
                    {formatPeso(item.revenue)}
                  </span>
                </div>
              ))}
              {topProducts.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-6">
                  No sales recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-[#132652] to-blue-700 rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-200">
              <Crown className="w-4 h-4" />
              Unlock TindaCloud Pro (₱499/mo)
            </span>
            <h3 className="text-lg font-extrabold">
              Get 7-Day Sales Charts, Excel Export &amp; Cloud Sync Queue
            </h3>
            <p className="text-xs text-blue-100/85 max-w-xl">
              Switch to Pro Mode in the top bar anytime to preview interactive
              revenue charts, top-selling product insights, camera barcode
              scanning, and `.xlsx` / JSON backup exports.
            </p>
          </div>
          <button
            type="button"
            onClick={onUpgradeToPro}
            className="min-h-[46px] px-5 rounded-xl bg-white hover:bg-blue-50 text-[#132652] font-extrabold text-sm shrink-0 transition-colors"
          >
            Switch to Pro Mode
          </button>
        </div>
      )}

      {/* Recent Transactions Table */}
      <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#132652]">
            Recent Sales Transactions
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            Showing latest {Math.min(12, sales.length)} of {sales.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EAF1FB] border-b border-blue-200/70 text-[11px] font-bold uppercase text-[#132652]">
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sales.slice(0, 12).map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900">
                    {sale.receiptNo}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {formatDateTime(sale.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        sale.paymentMethod === 'Utang'
                          ? 'bg-rose-100 text-rose-700'
                          : sale.paymentMethod === 'GCash/Maya'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {sale.paymentMethod}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    {sale.customerName || 'Walk-in'}
                  </td>
                  <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                    {formatPeso(sale.total)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setViewingSale(sale)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF1FB] hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ReceiptModal
        sale={viewingSale}
        storeSettings={storeSettings}
        onClose={() => setViewingSale(null)}
      />
    </div>
  );
};
