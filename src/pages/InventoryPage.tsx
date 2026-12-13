import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  PackagePlus,
  AlertTriangle,
  X,
  ScanBarcode,
  Filter,
} from 'lucide-react';
import {
  db,
  PRODUCT_CATEGORIES,
  type PlanMode,
  type Product,
} from '../db/db';
import { formatPeso } from '../utils/format';
import { BarcodeScannerModal } from '../components/modals/BarcodeScannerModal';

interface InventoryPageProps {
  planMode: PlanMode;
}

type StockFilter = 'all' | 'low' | 'out';

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  costPrice: string;
  sellingPrice: string;
  stock: string;
  lowStockThreshold: string;
  unit: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  sku: '',
  barcode: '',
  category: PRODUCT_CATEGORIES[0],
  costPrice: '',
  sellingPrice: '',
  stock: '0',
  lowStockThreshold: '10',
  unit: 'pack',
};

export const InventoryPage: React.FC<InventoryPageProps> = ({ planMode }) => {
  const isPro = planMode === 'pro';
  const products = useLiveQuery(() => db.products.orderBy('name').toArray(), [], []);

  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Add/Edit Product Modal
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Restock Modal
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('10');

  const stats = useMemo(() => {
    const totalSkus = products.length;
    const lowStock = products.filter(
      (p) => p.stock > 0 && p.stock <= p.lowStockThreshold
    ).length;
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    const inventoryValue = products.reduce(
      (sum, p) => sum + p.costPrice * p.stock,
      0
    );
    return { totalSkus, lowStock, outOfStock, inventoryValue };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= p.lowStockThreshold)) {
        return false;
      }
      if (stockFilter === 'out' && p.stock > 0) {
        return false;
      }
      if (categoryFilter !== 'All' && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, search, stockFilter, categoryFilter]);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      sku: product.sku,
      barcode: product.barcode,
      category: product.category,
      costPrice: String(product.costPrice),
      sellingPrice: String(product.sellingPrice),
      stock: String(product.stock),
      lowStockThreshold: String(product.lowStockThreshold),
      unit: product.unit,
    });
    setFormOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const payload: Omit<Product, 'id'> = {
      name: form.name.trim(),
      sku:
        form.sku.trim() ||
        `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: form.barcode.trim(),
      category: form.category,
      costPrice: Math.max(0, parseFloat(form.costPrice) || 0),
      sellingPrice: Math.max(0, parseFloat(form.sellingPrice) || 0),
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      lowStockThreshold: Math.max(0, parseInt(form.lowStockThreshold, 10) || 5),
      unit: form.unit.trim() || 'pc',
      updatedAt: Date.now(),
    };

    if (form.id !== undefined) {
      await db.products.update(form.id, payload);
    } else {
      await db.products.add(payload);
    }
    setFormOpen(false);
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!product.id) return;
    if (!window.confirm(`Delete "${product.name}" from inventory?`)) return;
    await db.products.delete(product.id);
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct?.id) return;
    const addAmt = parseInt(restockQty, 10) || 0;
    if (addAmt <= 0) return;
    await db.products.update(restockProduct.id, {
      stock: restockProduct.stock + addAmt,
      updatedAt: Date.now(),
    });
    setRestockProduct(null);
    setRestockQty('10');
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header + Add CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#132652]">
            Inventory Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Track stocks, cost-to-selling margins, SKUs, and restock alerts
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[46px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm shrink-0"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <p className="text-xs font-semibold text-slate-600">Total Products</p>
          <p className="text-2xl font-extrabold text-[#132652] mt-1">
            {stats.totalSkus}
          </p>
        </div>
        <div className="bg-[#EAF1FB] rounded-2xl p-4 border border-blue-200/70">
          <p className="text-xs font-semibold text-slate-600">Inventory Value</p>
          <p className="text-2xl font-extrabold text-[#132652] mt-1">
            {formatPeso(stats.inventoryValue)}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setStockFilter(stockFilter === 'low' ? 'all' : 'low')
          }
          className={`text-left rounded-2xl p-4 border transition-all ${
            stockFilter === 'low'
              ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <p className="text-xs font-semibold text-amber-700 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Low Stock Items
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            {stats.lowStock}
          </p>
        </button>
        <button
          type="button"
          onClick={() =>
            setStockFilter(stockFilter === 'out' ? 'all' : 'out')
          }
          className={`text-left rounded-2xl p-4 border transition-all ${
            stockFilter === 'out'
              ? 'bg-rose-50 border-rose-400 ring-1 ring-rose-400'
              : 'bg-white border-slate-200 hover:border-rose-300'
          }`}
        >
          <p className="text-xs font-semibold text-rose-700">Out of Stock</p>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">
            {stats.outOfStock}
          </p>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, or barcode..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="All">All Categories</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-xl">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'low', label: 'Low Stock' },
                { id: 'out', label: 'Out' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStockFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold min-h-[34px] ${
                  stockFilter === f.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product Table (Desktop) & Cards (Mobile) */}
      <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden shadow-xs">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EAF1FB] border-b border-blue-200/70 text-[11px] font-bold uppercase tracking-wider text-[#132652]">
                <th className="py-3.5 px-4">Product &amp; SKU</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Cost</th>
                <th className="py-3.5 px-4 text-right">Selling</th>
                <th className="py-3.5 px-4 text-right">Margin</th>
                <th className="py-3.5 px-4 text-center">Stock</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredProducts.map((p) => {
                const profit = p.sellingPrice - p.costPrice;
                const marginPct =
                  p.sellingPrice > 0 ? (profit / p.sellingPrice) * 100 : 0;
                const isOut = p.stock <= 0;
                const isLow = p.stock > 0 && p.stock <= p.lowStockThreshold;

                return (
                  <tr
                    key={p.id}
                    className={`hover:bg-slate-50/80 ${
                      isOut ? 'bg-rose-50/40' : isLow ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {p.sku} {p.barcode ? `• ${p.barcode}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {p.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">
                      {formatPeso(p.costPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatPeso(p.sellingPrice)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-xs font-bold text-emerald-700">
                        +{formatPeso(profit)}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {marginPct.toFixed(0)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          isOut
                            ? 'bg-rose-100 text-rose-800'
                            : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRestockProduct(p);
                            setRestockQty('12');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          Restock
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredProducts.map((p) => {
            const profit = p.sellingPrice - p.costPrice;
            const isOut = p.stock <= 0;
            const isLow = p.stock > 0 && p.stock <= p.lowStockThreshold;
            return (
              <div key={p.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{p.name}</h4>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {p.sku} • {p.category}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                      isOut
                        ? 'bg-rose-100 text-rose-800'
                        : isLow
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {p.stock} {p.unit}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Cost: {formatPeso(p.costPrice)}</span>
                  <span className="font-bold text-slate-900">
                    Sell: {formatPeso(p.sellingPrice)}
                  </span>
                  <span className="font-bold text-emerald-700">
                    +{formatPeso(profit)}
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRestockProduct(p);
                      setRestockQty('12');
                    }}
                    className="flex-1 min-h-[40px] rounded-xl bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <PackagePlus className="w-4 h-4" />
                    Restock
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(p)}
                    className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p)}
                    className="min-h-[40px] px-3 rounded-xl border border-rose-200 text-rose-600 text-xs"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-12 text-slate-400 text-sm">
            No products match your current filter.
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 my-auto">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#132652] text-white">
              <h3 className="font-bold text-base">
                {form.id ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Lucky Me! Pancit Canton Original"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Auto-generated"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Barcode (EAN / UPC)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) =>
                      setForm({ ...form, barcode: e.target.value })
                    }
                    placeholder="e.g. 4807770270017"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                  {isPro && (
                    <button
                      type="button"
                      onClick={() => setScannerOpen(true)}
                      className="px-3.5 min-h-[44px] rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <ScanBarcode className="w-4 h-4 text-white" />
                      Scan
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Cost Price (₱) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={form.costPrice}
                    onChange={(e) =>
                      setForm({ ...form, costPrice: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Selling Price (₱) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={form.sellingPrice}
                    onChange={(e) =>
                      setForm({ ...form, sellingPrice: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Low Alert
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockThreshold}
                    onChange={(e) =>
                      setForm({ ...form, lowStockThreshold: e.target.value })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="pack/pc"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="flex-1 min-h-[46px] rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
                >
                  {form.id ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      {restockProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5 border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base text-slate-900">
                Restock Product
              </h3>
              <button
                type="button"
                onClick={() => setRestockProduct(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {restockProduct.name}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Current Stock: <strong>{restockProduct.stock}</strong>{' '}
              {restockProduct.unit}(s)
            </p>
            <form onSubmit={handleRestockSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantity to Add
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-base font-bold"
                />
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[6, 12, 24, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRestockQty(String(n))}
                      className="min-h-[36px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                    >
                      +{n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockProduct(null)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
                >
                  Confirm Restock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => setForm((f) => ({ ...f, barcode: code }))}
      />
    </div>
  );
};
