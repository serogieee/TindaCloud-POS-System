import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  UserPlus,
  Search,
  Banknote,
  AlertCircle,
  Calendar,
  Phone,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Edit3,
} from 'lucide-react';
import { db, type Customer } from '../db/db';
import {
  formatDateOnly,
  formatDateTime,
  formatPeso,
  isOverdue,
} from '../utils/format';

export const UtangPage: React.FC = () => {
  const customers = useLiveQuery(
    () => db.customers.orderBy('balance').reverse().toArray(),
    [],
    []
  );

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unpaid' | 'overdue'>(
    'all'
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    null
  );

  // Add/Edit Customer Modal
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cLimit, setCLimit] = useState('1000');
  const [cDueDate, setCDueDate] = useState('');
  const [cNotes, setCNotes] = useState('');

  // Record Payment Modal
  const [payCustomer, setPayCustomer] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Cash' | 'GCash/Maya'>('Cash');
  const [payNote, setPayNote] = useState('');

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || customers[0] || null,
    [customers, selectedCustomerId]
  );

  const ledgerEntries = useLiveQuery(
    async () => {
      if (!selectedCustomer?.id) return [];
      const rows = await db.utangTransactions
        .where('customerId')
        .equals(selectedCustomer.id)
        .toArray();
      return rows.sort((a, b) => b.createdAt - a.createdAt);
    },
    [selectedCustomer?.id],
    []
  );

  const summary = useMemo(() => {
    const totalUnpaid = customers.reduce((s, c) => s + c.balance, 0);
    const activeDebtors = customers.filter((c) => c.balance > 0).length;
    const overdueCount = customers.filter(
      (c) => c.balance > 0 && isOverdue(c.dueDate)
    ).length;
    return { totalUnpaid, activeDebtors, overdueCount };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filterMode === 'unpaid' && c.balance <= 0) return false;
      if (filterMode === 'overdue' && !(c.balance > 0 && isOverdue(c.dueDate))) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, filterMode]);

  const openAddCustomer = () => {
    const due = new Date();
    due.setDate(due.getDate() + 14);
    setEditingCustomer(null);
    setCName('');
    setCPhone('');
    setCAddress('');
    setCLimit('1000');
    setCDueDate(due.toISOString().split('T')[0]);
    setCNotes('');
    setCustModalOpen(true);
  };

  const openEditCustomer = (c: Customer) => {
    setEditingCustomer(c);
    setCName(c.name);
    setCPhone(c.phone);
    setCAddress(c.address || '');
    setCLimit(String(c.creditLimit));
    setCDueDate(c.dueDate || '');
    setCNotes(c.notes || '');
    setCustModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    if (editingCustomer?.id) {
      await db.customers.update(editingCustomer.id, {
        name: cName.trim(),
        phone: cPhone.trim() || 'N/A',
        address: cAddress.trim(),
        creditLimit: Math.max(0, parseFloat(cLimit) || 0),
        dueDate: cDueDate || undefined,
        notes: cNotes.trim(),
      });
    } else {
      const id = await db.customers.add({
        name: cName.trim(),
        phone: cPhone.trim() || 'N/A',
        address: cAddress.trim(),
        creditLimit: Math.max(0, parseFloat(cLimit) || 0),
        balance: 0,
        dueDate: cDueDate || undefined,
        notes: cNotes.trim(),
        createdAt: Date.now(),
      });
      setSelectedCustomerId(id);
    }
    setCustModalOpen(false);
  };

  const openPaymentModal = (c: Customer) => {
    setPayCustomer(c);
    setPayAmount(String(c.balance));
    setPayMethod('Cash');
    setPayNote('');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payCustomer?.id) return;
    const amt = parseFloat(payAmount) || 0;
    if (amt <= 0) return;

    await db.transaction('rw', db.customers, db.utangTransactions, async () => {
      const fresh = await db.customers.get(payCustomer.id!);
      if (!fresh) return;
      const applied = Math.min(amt, fresh.balance);
      const newBalance = Math.max(0, fresh.balance - applied);
      await db.customers.update(fresh.id!, { balance: newBalance });
      await db.utangTransactions.add({
        customerId: fresh.id!,
        type: 'payment',
        amount: applied,
        balanceAfter: newBalance,
        paymentMethod: payMethod,
        note:
          payNote.trim() ||
          (newBalance === 0 ? 'Full settlement' : 'Partial payment'),
        createdAt: Date.now(),
      });
    });

    setPayCustomer(null);
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#132652]">
            Utang Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Track suki credit limits, due dates, itemized utang, and partial/full
            payments
          </p>
        </div>
        <button
          type="button"
          onClick={openAddCustomer}
          className="min-h-[46px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm shrink-0"
        >
          <UserPlus className="w-5 h-5" />
          Add Customer
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <p className="text-xs font-semibold text-slate-600">
            Total Unpaid Utang
          </p>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">
            {formatPeso(summary.totalUnpaid)}
          </p>
        </div>
        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <p className="text-xs font-semibold text-slate-600">
            Accounts with Balance
          </p>
          <p className="text-2xl font-extrabold text-[#132652] mt-1">
            {summary.activeDebtors}{' '}
            <span className="text-xs font-medium text-slate-500">
              / {customers.length} suki
            </span>
          </p>
        </div>
        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <p className="text-xs font-semibold text-amber-700 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            Overdue Accounts
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            {summary.overdueCount}
          </p>
        </div>
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Suki Customer List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search suki name or mobile..."
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'all', label: 'All Suki' },
                  { id: 'unpaid', label: 'With Balance' },
                  { id: 'overdue', label: 'Overdue' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`py-1.5 rounded-lg text-xs font-bold min-h-[34px] ${
                    filterMode === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {filteredCustomers.map((c) => {
              const active = selectedCustomer?.id === c.id;
              const overdue = c.balance > 0 && isOverdue(c.dueDate);
              const pct =
                c.creditLimit > 0
                  ? Math.min(100, (c.balance / c.creditLimit) * 100)
                  : 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomerId(c.id!)}
                  className={`w-full text-left p-4 transition-colors ${
                    active
                      ? 'bg-[#EAF1FB] border-l-4 border-l-blue-600'
                      : 'hover:bg-blue-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-sm truncate">
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" />
                        {c.phone}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-extrabold ${
                          c.balance > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatPeso(c.balance)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Limit: {formatPeso(c.creditLimit)}
                      </p>
                    </div>
                  </div>

                  {/* Credit Utilization Bar */}
                  <div className="mt-2.5 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 90
                          ? 'bg-rose-600'
                          : pct >= 60
                          ? 'bg-amber-500'
                          : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Due: {formatDateOnly(c.dueDate || '')}
                    </span>
                    {overdue ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">
                        Overdue
                      </span>
                    ) : c.balance === 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                        Settled
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
            {filteredCustomers.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-400">
                No suki customers found.
              </div>
            )}
          </div>
        </div>

        {/* Right: Customer Detail & Itemized Ledger */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {selectedCustomer ? (
            <>
              <div className="p-5 border-b border-slate-200 bg-slate-50/70">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-extrabold text-slate-900">
                        {selectedCustomer.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => openEditCustomer(selectedCustomer)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
                        title="Edit customer details"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedCustomer.phone}
                      {selectedCustomer.address
                        ? ` • ${selectedCustomer.address}`
                        : ''}
                    </p>
                    {selectedCustomer.notes && (
                      <p className="text-xs text-slate-600 mt-1 italic">
                        &ldquo;{selectedCustomer.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={selectedCustomer.balance <= 0}
                    onClick={() => openPaymentModal(selectedCustomer)}
                    className={`min-h-[46px] px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shrink-0 ${
                      selectedCustomer.balance > 0
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    Record Payment
                  </button>
                </div>

                {/* Balance Strip */}
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="bg-white rounded-xl p-3 border border-slate-200">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Unpaid Balance
                    </p>
                    <p className="text-base sm:text-lg font-extrabold text-rose-700">
                      {formatPeso(selectedCustomer.balance)}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-slate-200">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Credit Limit
                    </p>
                    <p className="text-base sm:text-lg font-extrabold text-slate-900">
                      {formatPeso(selectedCustomer.creditLimit)}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-slate-200">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Due Date
                    </p>
                    <p
                      className={`text-sm sm:text-base font-extrabold ${
                        selectedCustomer.balance > 0 &&
                        isOverdue(selectedCustomer.dueDate)
                          ? 'text-rose-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {formatDateOnly(selectedCustomer.dueDate || '')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Transaction History */}
              <div className="p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Itemized Credit &amp; Payment History
                </h3>
                {ledgerEntries.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">
                    No utang transactions recorded for this customer yet.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {ledgerEntries.map((entry) => {
                      const isCredit = entry.type === 'credit';
                      return (
                        <div
                          key={entry.id}
                          className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3 bg-white"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isCredit
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowUpRight className="w-4 h-4" />
                              ) : (
                                <ArrowDownLeft className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900">
                                {isCredit
                                  ? `Utang Purchase ${
                                      entry.receiptNo ? `(${entry.receiptNo})` : ''
                                    }`
                                  : `Payment Received (${
                                      entry.paymentMethod || 'Cash'
                                    })`}
                              </p>
                              {entry.itemsSummary && (
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                  {entry.itemsSummary}
                                </p>
                              )}
                              {entry.note && (
                                <p className="text-xs text-slate-500 mt-0.5">
                                  Note: {entry.note}
                                </p>
                              )}
                              <p className="text-[11px] text-slate-400 mt-1">
                                {formatDateTime(entry.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p
                              className={`text-sm font-extrabold ${
                                isCredit ? 'text-rose-700' : 'text-emerald-700'
                              }`}
                            >
                              {isCredit ? '+' : '-'}
                              {formatPeso(entry.amount)}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Bal: {formatPeso(entry.balanceAfter)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-400 text-sm">
              Select a suki customer to view their credit ledger.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Suki Modal */}
      {custModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#132652] text-white">
              <h3 className="font-bold text-base">
                {editingCustomer ? 'Edit Suki Customer' : 'New Suki Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setCustModalOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="e.g. Aling Rosa Villanueva"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="0917-xxx-xxxx"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Credit Limit (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cLimit}
                    onChange={(e) => setCLimit(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-bold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Address / Purok
                  </label>
                  <input
                    type="text"
                    value={cAddress}
                    onChange={(e) => setCAddress(e.target.value)}
                    placeholder="Blk / Street"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Due Date
                  </label>
                  <input
                    type="date"
                    value={cDueDate}
                    onChange={(e) => setCDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  placeholder="e.g. Pays every payday"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCustModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5 border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base text-slate-900">
                Record Utang Payment
              </h3>
              <button
                type="button"
                onClick={() => setPayCustomer(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm font-bold text-slate-900">
              {payCustomer.name}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Current Balance:{' '}
              <strong className="text-rose-700">
                {formatPeso(payCustomer.balance)}
              </strong>
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Amount (₱)
                </label>
                <input
                  type="number"
                  min="1"
                  max={payCustomer.balance}
                  step="any"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-base font-extrabold"
                />
                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPayAmount(String(Math.round(payCustomer.balance / 2)))
                    }
                    className="min-h-[36px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                  >
                    50% Half
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPayAmount(String(Math.min(100, payCustomer.balance)))
                    }
                    className="min-h-[36px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                  >
                    ₱100
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(payCustomer.balance))}
                    className="min-h-[36px] rounded-lg bg-emerald-100 hover:bg-emerald-200 text-xs font-bold text-emerald-800"
                  >
                    Full Pay
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Cash', 'GCash/Maya'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                        payMethod === m
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-300 text-slate-700'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="e.g. Partial payment"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
