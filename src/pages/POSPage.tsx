import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Search,
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Banknote,
  Smartphone,
  BookOpen,
  AlertTriangle,
  UserPlus,
  Lock,
  X,
  CheckCircle2,
  ChevronUp,
} from 'lucide-react';
import {
  db,
  PRODUCT_CATEGORIES,
  type Customer,
  type PaymentMethod,
  type PlanMode,
  type Product,
  type Sale,
  type StoreSettings,
} from '../db/db';
import { formatPeso, generateReceiptNo } from '../utils/format';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { BarcodeScannerModal } from '../components/modals/BarcodeScannerModal';

interface POSPageProps {
  planMode: PlanMode;
  onUpgradeToPro: () => void;
  storeSettings?: StoreSettings;
}

interface CartItem {
  product: Product;
  qty: number;
}

export const POSPage: React.FC<POSPageProps> = ({
  planMode,
  onUpgradeToPro,
  storeSettings,
}) => {
  const isPro = planMode === 'pro';
  const products = useLiveQuery(() => db.products.orderBy('name').toArray(), [], []);
  const customers = useLiveQuery(() => db.customers.orderBy('name').toArray(), [], []);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [allowOverLimit, setAllowOverLimit] = useState(false);

  // Quick-add Suki Customer state
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustLimit, setNewCustLimit] = useState('1000');

  // Mobile slide-up cart drawer
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Modals & feedback
  const [scannerOpen, setScannerOpen] = useState(false);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [toast, setToast] = useState<{ type: 'error' | 'info'; message: string } | null>(
    null
  );
  const [isProcessing, setIsProcessing] = useState(false);

  const showToast = (message: string, type: 'error' | 'info' = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, search, selectedCategory]);

  const cartMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart) {
      if (item.product.id !== undefined) {
        map.set(item.product.id, item.qty);
      }
    }
    return map;
  }, [cart]);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.sellingPrice * item.qty, 0),
    [cart]
  );

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const parsedTendered = parseFloat(cashTendered) || 0;
  const changeAmount = Math.max(0, parsedTendered - cartTotal);

  const selectedCustomer: Customer | undefined = useMemo(() => {
    const idNum = Number(selectedCustomerId);
    if (!idNum) return undefined;
    return customers.find((c) => c.id === idNum);
  }, [customers, selectedCustomerId]);

  const projectedBalance = selectedCustomer
    ? selectedCustomer.balance + cartTotal
    : 0;
  const exceedsCreditLimit = Boolean(
    selectedCustomer && projectedBalance > selectedCustomer.creditLimit
  );

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock.`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          showToast(
            `Only ${product.stock} ${product.unit}(s) of ${product.name} available.`,
            'error'
          );
          return prev;
        }
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateCartQty = (productId: number, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const liveProduct = products.find((p) => p.id === productId) || item.product;
          const nextQty = item.qty + delta;
          if (nextQty > liveProduct.stock) {
            showToast(
              `Stock limit reached (${liveProduct.stock} ${liveProduct.unit}s left).`,
              'error'
            );
            return item;
          }
          return { ...item, product: liveProduct, qty: nextQty };
        })
        .filter((item) => item.qty > 0);
    });
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleBarcodeScan = (code: string) => {
    const found = products.find(
      (p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase()
    );
    if (found) {
      addToCart(found);
      showToast(`Scanned: ${found.name}`, 'info');
    } else {
      showToast(`No product matched barcode "${code}".`, 'error');
    }
  };

  const handleQuickCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const due = new Date();
    due.setDate(due.getDate() + 14);
    const id = await db.customers.add({
      name: newCustName.trim(),
      phone: newCustPhone.trim() || 'N/A',
      creditLimit: Math.max(0, Number(newCustLimit) || 1000),
      balance: 0,
      dueDate: due.toISOString().split('T')[0],
      createdAt: Date.now(),
    });
    setSelectedCustomerId(String(id));
    setNewCustName('');
    setNewCustPhone('');
    setNewCustLimit('1000');
    setShowQuickCustomer(false);
    showToast('New suki customer added.', 'info');
  };

  const canCheckout = useMemo(() => {
    if (cart.length === 0 || isProcessing) return false;
    if (paymentMethod === 'Cash') {
      return parsedTendered >= cartTotal;
    }
    if (paymentMethod === 'Utang') {
      if (!selectedCustomer) return false;
      if (exceedsCreditLimit && !allowOverLimit) return false;
      return true;
    }
    return true;
  }, [
    cart.length,
    isProcessing,
    paymentMethod,
    parsedTendered,
    cartTotal,
    selectedCustomer,
    exceedsCreditLimit,
    allowOverLimit,
  ]);

  const handleCompleteSale = async () => {
    if (!canCheckout) return;
    setIsProcessing(true);

    try {
      const receiptNo = generateReceiptNo();
      const now = Date.now();
      let createdSale: Sale | null = null;

      await db.transaction(
        'rw',
        db.products,
        db.sales,
        db.customers,
        db.utangTransactions,
        async () => {
          // 1. Validate live stock & deduct
          const saleItems = [];
          let totalCost = 0;

          for (const item of cart) {
            const prodId = item.product.id!;
            const fresh = await db.products.get(prodId);
            if (!fresh || fresh.stock < item.qty) {
              throw new Error(
                `Insufficient stock for ${item.product.name} (available: ${fresh?.stock ?? 0}).`
              );
            }
            await db.products.update(prodId, {
              stock: fresh.stock - item.qty,
              updatedAt: now,
            });
            saleItems.push({
              productId: prodId,
              name: fresh.name,
              qty: item.qty,
              unitPrice: fresh.sellingPrice,
              costPrice: fresh.costPrice,
              subtotal: fresh.sellingPrice * item.qty,
            });
            totalCost += fresh.costPrice * item.qty;
          }

          const amountTendered =
            paymentMethod === 'Cash'
              ? parsedTendered
              : paymentMethod === 'GCash/Maya'
              ? cartTotal
              : 0;
          const change =
            paymentMethod === 'Cash' ? Math.max(0, parsedTendered - cartTotal) : 0;

          // 2. Insert sale record (synced=0 so Pro Cloud Sync queue tracks new sales)
          const saleRecord: Omit<Sale, 'id'> = {
            receiptNo,
            items: saleItems,
            subtotal: cartTotal,
            total: cartTotal,
            totalCost,
            paymentMethod,
            amountTendered,
            change,
            customerId: selectedCustomer?.id,
            customerName: selectedCustomer?.name,
            referenceNo:
              paymentMethod === 'GCash/Maya' && referenceNo.trim()
                ? referenceNo.trim()
                : undefined,
            synced: 0,
            createdAt: now,
          };

          const saleId = await db.sales.add(saleRecord);
          createdSale = { ...saleRecord, id: saleId };

          // 3. If Utang, update customer balance & log ledger entry
          if (paymentMethod === 'Utang' && selectedCustomer?.id) {
            const freshCust = await db.customers.get(selectedCustomer.id);
            if (freshCust) {
              const newBal = freshCust.balance + cartTotal;
              await db.customers.update(selectedCustomer.id, {
                balance: newBal,
              });
              const itemsSummary = saleItems
                .map((i) => `${i.name} (${i.qty})`)
                .join(', ');
              await db.utangTransactions.add({
                customerId: selectedCustomer.id,
                type: 'credit',
                amount: cartTotal,
                balanceAfter: newBal,
                saleId,
                receiptNo,
                itemsSummary,
                createdAt: now,
              });
            }
          }
        }
      );

      // Reset cart & open receipt
      setCart([]);
      setCashTendered('');
      setReferenceNo('');
      setAllowOverLimit(false);
      setMobileCartOpen(false);
      if (createdSale) {
        setCompletedSale(createdSale);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Checkout failed. Please retry.',
        'error'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Shared Cart & Checkout Panel (used on Desktop right pane & Mobile slide-up drawer)
  const renderCartPanel = (isMobileDrawer: boolean) => (
    <div className="flex flex-col h-full bg-white">
      {/* Cart Header */}
      <div className="px-4 py-3.5 border-b border-blue-100 flex items-center justify-between shrink-0 bg-[#F8FAFF]">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-[#132652]">
            Current Transaction{' '}
            {totalItemsCount > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800">
                {totalItemsCount}
              </span>
            )}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs font-semibold text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg"
            >
              Clear
            </button>
          )}
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {cart.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center text-slate-400 py-8">
            <ShoppingBag className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-sm font-medium text-slate-500">
              Cart is empty
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Tap products or scan a barcode to start a sale
            </p>
          </div>
        ) : (
          cart.map(({ product, qty }) => {
            const liveProd =
              products.find((p) => p.id === product.id) || product;
            const atMaxStock = qty >= liveProd.stock;
            return (
              <div
                key={product.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatPeso(product.sellingPrice)} × {qty} ={' '}
                    <span className="font-bold text-blue-700">
                      {formatPeso(product.sellingPrice * qty)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCartQty(product.id!, -1)}
                    className="w-9 h-9 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 active:scale-95"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-slate-900">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={atMaxStock}
                    onClick={() => updateCartQty(product.id!, 1)}
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center active:scale-95 ${
                      atMaxStock
                        ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id!)}
                    className="w-9 h-9 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center ml-0.5"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checkout Footer */}
      <div className="border-t border-slate-200 p-4 space-y-3.5 bg-slate-50/70 shrink-0">
        {/* Total Display */}
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-slate-600">
            Total
          </span>
          <span className="text-2xl font-extrabold text-[#132652] tracking-tight">
            {formatPeso(cartTotal)}
          </span>
        </div>

        {/* Payment Method Selector */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'Cash', label: 'Cash', icon: Banknote },
              { id: 'GCash/Maya', label: 'GCash/Maya', icon: Smartphone },
              { id: 'Utang', label: 'Utang', icon: BookOpen },
            ] as const
          ).map((method) => {
            const Icon = method.icon;
            const active = paymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => {
                  setPaymentMethod(method.id);
                  setAllowOverLimit(false);
                }}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? method.id === 'Utang'
                      ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                      : 'bg-blue-600 border-blue-600 text-white shadow-sm'
                    : 'bg-white border-blue-200 text-slate-700 hover:bg-blue-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{method.label}</span>
              </button>
            );
          })}
        </div>

        {/* Cash Tendered & Quick Cash Buttons */}
        {paymentMethod === 'Cash' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                  ₱
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder="Amount tendered"
                  className="w-full min-h-[44px] pl-7 pr-3 rounded-xl border border-blue-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="px-3 py-2 rounded-xl bg-[#EAF1FB] border border-blue-200 text-right min-w-[110px]">
                <span className="block text-[10px] font-semibold uppercase text-blue-700">
                  Sukli (Change)
                </span>
                <span className="text-sm font-extrabold text-[#132652]">
                  {formatPeso(changeAmount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              <button
                type="button"
                onClick={() => setCashTendered(cartTotal > 0 ? String(cartTotal) : '')}
                className="min-h-[38px] rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-900 text-xs font-bold"
              >
                Exact
              </button>
              {[50, 100, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashTendered(String(amt))}
                  className="min-h-[38px] rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold"
                >
                  ₱{amt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* GCash / Maya Reference */}
        {paymentMethod === 'GCash/Maya' && (
          <div>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="GCash / Maya Ref # (optional)"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        )}

        {/* Utang Customer Selector & Credit Limit Validation */}
        {paymentMethod === 'Utang' && (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <select
                value={selectedCustomerId}
                onChange={(e) => {
                  setSelectedCustomerId(e.target.value);
                  setAllowOverLimit(false);
                }}
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">-- Select Suki Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Bal: {formatPeso(c.balance)} / Limit:{' '}
                    {formatPeso(c.creditLimit)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowQuickCustomer((v) => !v)}
                className="px-3 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center gap-1 text-xs font-semibold shrink-0"
                title="Add new suki customer"
              >
                <UserPlus className="w-4 h-4" />
                <span className="hidden sm:inline">New</span>
              </button>
            </div>

            {/* Inline Quick-Create Suki Form */}
            {showQuickCustomer && (
              <form
                onSubmit={handleQuickCreateCustomer}
                className="p-3 rounded-xl bg-white border border-slate-300 space-y-2"
              >
                <p className="text-xs font-bold text-slate-700">
                  Quick Add Suki Customer
                </p>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Full name (e.g. Mang Tonyo)"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="Mobile #"
                    className="min-h-[40px] px-3 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    value={newCustLimit}
                    onChange={(e) => setNewCustLimit(e.target.value)}
                    placeholder="Credit Limit ₱"
                    className="min-h-[40px] px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 min-h-[38px] rounded-lg bg-blue-600 text-white text-xs font-bold"
                  >
                    Save &amp; Select
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickCustomer(false)}
                    className="px-3 min-h-[38px] rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Credit Limit Status & Warning */}
            {selectedCustomer && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  exceedsCreditLimit
                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex justify-between font-semibold">
                  <span>Current Balance:</span>
                  <span>{formatPeso(selectedCustomer.balance)}</span>
                </div>
                <div className="flex justify-between font-bold mt-0.5">
                  <span>New Balance After Sale:</span>
                  <span className={exceedsCreditLimit ? 'text-rose-700' : ''}>
                    {formatPeso(projectedBalance)} /{' '}
                    {formatPeso(selectedCustomer.creditLimit)}
                  </span>
                </div>
                {exceedsCreditLimit && (
                  <div className="mt-2 pt-2 border-t border-rose-200 space-y-1.5">
                    <p className="flex items-center gap-1.5 font-bold text-rose-700">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Exceeds credit limit by{' '}
                      {formatPeso(projectedBalance - selectedCustomer.creditLimit)}
                    </p>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allowOverLimit}
                        onChange={(e) => setAllowOverLimit(e.target.checked)}
                        className="w-4 h-4 accent-rose-600 rounded"
                      />
                      <span className="font-medium text-rose-800">
                        Owner override — approve over-limit utang
                      </span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Complete Sale CTA */}
        <button
          type="button"
          disabled={!canCheckout}
          onClick={handleCompleteSale}
          className={`w-full min-h-[50px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm ${
            canCheckout
              ? paymentMethod === 'Utang'
                ? 'bg-rose-600 hover:bg-rose-700 text-white active:scale-[0.99]'
                : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-[0.99]'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <CheckCircle2 className="w-5 h-5" />
          {isProcessing
            ? 'Processing...'
            : paymentMethod === 'Utang'
            ? `Record Utang (${formatPeso(cartTotal)})`
            : `Proceed to Payment (${formatPeso(cartTotal)})`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] flex flex-col lg:flex-row overflow-hidden">
      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 border ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.type === 'error' && <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Left Pane: Product Search + Grid */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Search & Barcode Bar */}
        <div className="p-3 sm:p-4 bg-white border-b border-blue-100 space-y-3 shrink-0">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product (e.g., Lucky Me, Kopiko, SKU)..."
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-blue-200 bg-[#F8FAFF] focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (isPro) {
                  setScannerOpen(true);
                } else {
                  showToast(
                    'Camera Barcode Scanner is a Pro Plan (₱499/mo) feature.',
                    'info'
                  );
                }
              }}
              className={`min-h-[46px] px-3.5 sm:px-4 rounded-xl font-semibold text-sm flex items-center gap-2 shrink-0 transition-colors ${
                isPro
                  ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-500 border border-slate-300 hover:bg-slate-200'
              }`}
              title={
                isPro ? 'Scan Barcode with Camera' : 'Unlock in Pro Plan (₱499/mo)'
              }
            >
              {isPro ? (
                <ScanBarcode className="w-5 h-5 text-white" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Scan</span>
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {['All', ...PRODUCT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-[#EAF1FB] text-[#132652] hover:bg-blue-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {!isPro && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <span>
                <strong>Basic Mode:</strong> Switch to Pro (₱499/mo) to unlock
                Camera Barcode Scanner &amp; Cloud Sync.
              </span>
              <button
                type="button"
                onClick={onUpgradeToPro}
                className="font-bold text-blue-700 underline shrink-0"
              >
                Try Pro
              </button>
            </div>
          )}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 pb-36 lg:pb-6">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <p className="text-sm font-medium text-slate-600">
                No products found matching &ldquo;{search}&rdquo;
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
              {filteredProducts.map((product) => {
                const inCartQty = cartMap.get(product.id!) || 0;
                const outOfStock = product.stock <= 0;
                const lowStock =
                  product.stock > 0 && product.stock <= product.lowStockThreshold;
                const maxReached = inCartQty >= product.stock;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => addToCart(product)}
                    className={`relative text-left p-3.5 rounded-2xl border transition-all flex flex-col justify-between min-h-[126px] active:scale-[0.98] ${
                      outOfStock
                        ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                        : inCartQty > 0
                        ? 'bg-[#EAF1FB] border-blue-500 ring-1 ring-blue-500 shadow-xs'
                        : 'bg-white border-blue-100 hover:border-blue-400 hover:shadow-sm'
                    }`}
                  >
                    {/* In-Cart Quantity Badge */}
                    {inCartQty > 0 && (
                      <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-md">
                        {inCartQty}
                      </span>
                    )}

                    <div>
                      <span className="inline-block text-[10px] font-semibold uppercase tracking-wide text-blue-600/80 mb-1">
                        {product.category}
                      </span>
                      <h4 className="text-sm font-bold text-[#132652] leading-snug line-clamp-2">
                        {product.name}
                      </h4>
                    </div>

                    <div className="mt-3 pt-2 border-t border-blue-50 flex items-end justify-between gap-1">
                      <div>
                        <p className="text-base font-extrabold text-[#132652] leading-none">
                          {formatPeso(product.sellingPrice)}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          per {product.unit}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          outOfStock
                            ? 'bg-slate-200 text-slate-600'
                            : lowStock
                            ? 'bg-amber-100 text-amber-800'
                            : maxReached
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {outOfStock
                          ? 'Out'
                          : `${product.stock} left`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Right Pane: Live Cart */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[390px] xl:w-[420px] border-l border-slate-200 bg-white shrink-0 h-full">
        {renderCartPanel(false)}
      </aside>

      {/* Mobile Sticky Floating Cart Bar (< lg) */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-20 px-3 pb-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="pointer-events-auto w-full min-h-[54px] px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-between transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-extrabold text-sm">
              {totalItemsCount}
            </span>
            <div className="text-left">
              <p className="text-xs text-blue-100 font-medium leading-none">
                View Cart &amp; Checkout
              </p>
              <p className="text-base font-extrabold leading-tight">
                {formatPeso(cartTotal)}
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1 text-xs font-bold bg-white/15 px-3 py-1.5 rounded-xl">
            Checkout
            <ChevronUp className="w-4 h-4" />
          </span>
        </button>
      </div>

      {/* Mobile Slide-Up Checkout Drawer */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="h-[88vh] bg-white rounded-t-3xl overflow-hidden shadow-2xl flex flex-col">
            {renderCartPanel(true)}
          </div>
        </div>
      )}

      {/* Modals */}
      <ReceiptModal
        sale={completedSale}
        storeSettings={storeSettings}
        onClose={() => setCompletedSale(null)}
      />
      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
      />
    </div>
  );
};
