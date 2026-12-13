import Dexie, { type Table } from 'dexie';

export type PlanMode = 'basic' | 'pro';
export type PaymentMethod = 'Cash' | 'GCash/Maya' | 'Utang';
export type StoreType =
  | 'Sari-Sari Store'
  | 'Mini-Mart'
  | 'Grocery'
  | 'Hardware'
  | 'Dry Goods'
  | 'Food & Beverage';
export type Municipality = 'Naawan' | 'Initao' | 'Manticao' | 'Other';

export const STORE_TYPES: readonly StoreType[] = [
  'Sari-Sari Store',
  'Mini-Mart',
  'Grocery',
  'Hardware',
  'Dry Goods',
  'Food & Beverage',
] as const;

export const MUNICIPALITIES: readonly Municipality[] = [
  'Naawan',
  'Initao',
  'Manticao',
  'Other',
] as const;

export interface Product {
  id?: number;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  lowStockThreshold: number;
  unit: string;
  updatedAt: number;
}

export interface SaleItem {
  productId: number;
  name: string;
  qty: number;
  unitPrice: number;
  costPrice: number;
  subtotal: number;
}

export interface Sale {
  id?: number;
  receiptNo: string;
  items: SaleItem[];
  subtotal: number;
  total: number;
  totalCost: number;
  paymentMethod: PaymentMethod;
  amountTendered: number;
  change: number;
  customerId?: number;
  customerName?: string;
  referenceNo?: string;
  synced: number; // 0 = pending sync, 1 = synced
  createdAt: number;
}

export interface Customer {
  id?: number;
  name: string;
  phone: string;
  address?: string;
  creditLimit: number;
  balance: number;
  dueDate?: string;
  notes?: string;
  createdAt: number;
}

export interface UtangTransaction {
  id?: number;
  customerId: number;
  type: 'credit' | 'payment';
  amount: number;
  balanceAfter: number;
  saleId?: number;
  receiptNo?: string;
  itemsSummary?: string;
  paymentMethod?: 'Cash' | 'GCash' | 'GCash/Maya';
  note?: string;
  createdAt: number;
}

export interface StoreSettings {
  key: string;
  storeName: string;
  ownerName?: string;
  storeType?: StoreType;
  municipality?: Municipality;
  storeAddress: string;
  storePhone: string;
  planMode: PlanMode;
  assistedOnboarding?: boolean;
  acceptedPrivacyPolicy?: boolean;
  hasCompletedOnboarding?: boolean;
  onboardedAt?: number;
  lastSyncedAt?: number;
}

export class TindaCloudDB extends Dexie {
  products!: Table<Product, number>;
  sales!: Table<Sale, number>;
  customers!: Table<Customer, number>;
  utangTransactions!: Table<UtangTransaction, number>;
  settings!: Table<StoreSettings, string>;

  constructor() {
    super('TindaCloudPOS_DB');
    this.version(1).stores({
      products: '++id, name, sku, barcode, category, stock',
      sales: '++id, receiptNo, paymentMethod, customerId, synced, createdAt',
      customers: '++id, name, phone, balance',
      utangTransactions: '++id, customerId, type, saleId, createdAt',
      settings: 'key',
    });
  }
}

export const db = new TindaCloudDB();

export const PRODUCT_CATEGORIES = [
  'Noodles & Canned',
  'Coffee & Dairy',
  'Condiments',
  'Beverages',
  'Snacks',
  'Hardware',
  'Personal Care',
] as const;

let initPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!initPromise) {
    initPromise = initializeSettings();
  }
  return initPromise;
}

async function initializeSettings(): Promise<void> {
  const existingSettings = await db.settings.get('store');
  if (!existingSettings) {
    await db.settings.put({
      key: 'store',
      storeName: 'Aling Nena Tindahan & Mini-Mart',
      ownerName: 'Aling Nena',
      storeType: 'Sari-Sari Store',
      municipality: 'Naawan',
      storeAddress: 'Poblacion, Naawan, Misamis Oriental',
      storePhone: '0917-555-0192',
      planMode: 'pro',
      assistedOnboarding: false,
      acceptedPrivacyPolicy: false,
      hasCompletedOnboarding: false,
      lastSyncedAt: Date.now() - 1000 * 60 * 4,
    });
  } else if (existingSettings.hasCompletedOnboarding === undefined) {
    await db.settings.update('store', {
      hasCompletedOnboarding: false,
    });
  }
}

export function buildSampleProducts(now = Date.now()): Omit<Product, 'id'>[] {
  return [
    {
      name: 'Lucky Me! Pancit Canton Calamansi',
      sku: 'NDL-001',
      barcode: '4807770270017',
      category: 'Noodles & Canned',
      costPrice: 12.5,
      sellingPrice: 16,
      stock: 48,
      lowStockThreshold: 12,
      unit: 'pack',
      updatedAt: now,
    },
    {
      name: 'Lucky Me! Pancit Canton Chilimansi',
      sku: 'NDL-002',
      barcode: '4807770270024',
      category: 'Noodles & Canned',
      costPrice: 12.5,
      sellingPrice: 16,
      stock: 9,
      lowStockThreshold: 12,
      unit: 'pack',
      updatedAt: now,
    },
    {
      name: 'Kopiko Black 3-in-1 (30g)',
      sku: 'COF-001',
      barcode: '8996001600269',
      category: 'Coffee & Dairy',
      costPrice: 8.5,
      sellingPrice: 12,
      stock: 60,
      lowStockThreshold: 15,
      unit: 'sachet',
      updatedAt: now,
    },
    {
      name: 'Bear Brand Swak Pack (33g)',
      sku: 'DRY-001',
      barcode: '4800361390804',
      category: 'Coffee & Dairy',
      costPrice: 10.5,
      sellingPrice: 14,
      stock: 35,
      lowStockThreshold: 10,
      unit: 'sachet',
      updatedAt: now,
    },
    {
      name: 'Silver Swan Soy Sauce 1L',
      sku: 'CND-001',
      barcode: '4800016644801',
      category: 'Condiments',
      costPrice: 44,
      sellingPrice: 54,
      stock: 14,
      lowStockThreshold: 5,
      unit: 'bottle',
      updatedAt: now,
    },
    {
      name: 'Datu Puti Vinegar 1L',
      sku: 'CND-002',
      barcode: '4800024556011',
      category: 'Condiments',
      costPrice: 38,
      sellingPrice: 48,
      stock: 4,
      lowStockThreshold: 6,
      unit: 'bottle',
      updatedAt: now,
    },
    {
      name: 'Coca-Cola 1.5L',
      sku: 'BEV-001',
      barcode: '5449000000996',
      category: 'Beverages',
      costPrice: 58,
      sellingPrice: 70,
      stock: 18,
      lowStockThreshold: 6,
      unit: 'bottle',
      updatedAt: now,
    },
    {
      name: 'C2 Green Tea Apple 500ml',
      sku: 'BEV-002',
      barcode: '4800016123016',
      category: 'Beverages',
      costPrice: 23,
      sellingPrice: 30,
      stock: 22,
      lowStockThreshold: 8,
      unit: 'bottle',
      updatedAt: now,
    },
    {
      name: 'Century Tuna Flakes in Oil 155g',
      sku: 'CAN-001',
      barcode: '4800152010202',
      category: 'Noodles & Canned',
      costPrice: 34,
      sellingPrice: 42,
      stock: 20,
      lowStockThreshold: 6,
      unit: 'can',
      updatedAt: now,
    },
    {
      name: 'Argentina Corned Beef 175g',
      sku: 'CAN-002',
      barcode: '4800152010554',
      category: 'Noodles & Canned',
      costPrice: 38,
      sellingPrice: 47,
      stock: 16,
      lowStockThreshold: 6,
      unit: 'can',
      updatedAt: now,
    },
    {
      name: 'SkyFlakes Crackers Single',
      sku: 'SNK-001',
      barcode: '4800016021015',
      category: 'Snacks',
      costPrice: 6.5,
      sellingPrice: 9,
      stock: 42,
      lowStockThreshold: 12,
      unit: 'pack',
      updatedAt: now,
    },
    {
      name: 'Safeguard White Soap 60g',
      sku: 'PRC-001',
      barcode: '4902430843218',
      category: 'Personal Care',
      costPrice: 24,
      sellingPrice: 32,
      stock: 5,
      lowStockThreshold: 8,
      unit: 'bar',
      updatedAt: now,
    },
    {
      name: 'Common Wire Nails 2"',
      sku: 'HDW-001',
      barcode: '2000001002001',
      category: 'Hardware',
      costPrice: 20,
      sellingPrice: 28,
      stock: 30,
      lowStockThreshold: 8,
      unit: '1/4 kg',
      updatedAt: now,
    },
    {
      name: 'Vulcaseal Sealant 75ml',
      sku: 'HDW-002',
      barcode: '4806502340751',
      category: 'Hardware',
      costPrice: 72,
      sellingPrice: 95,
      stock: 3,
      lowStockThreshold: 5,
      unit: 'pouch',
      updatedAt: now,
    },
  ];
}

export interface OnboardingPayload {
  storeName: string;
  ownerName: string;
  storeType: StoreType;
  municipality: Municipality;
  storePhone?: string;
  planMode: PlanMode;
  assistedOnboarding: boolean;
  acceptedPrivacyPolicy: boolean;
  inventoryMode: 'sample' | 'empty';
  quickProducts?: Array<{
    name: string;
    category: string;
    sellingPrice: number;
    stock: number;
    unit?: string;
  }>;
}

export async function completeStoreOnboarding(payload: OnboardingPayload): Promise<void> {
  const now = Date.now();
  const formattedAddress =
    payload.municipality === 'Other'
      ? 'Misamis Oriental, Philippines'
      : `${payload.municipality}, Misamis Oriental`;

  await db.transaction(
    'rw',
    [db.settings, db.products, db.sales, db.customers, db.utangTransactions],
    async () => {
      await db.products.clear();
      await db.sales.clear();
      await db.customers.clear();
      await db.utangTransactions.clear();

      await db.settings.put({
        key: 'store',
        storeName: payload.storeName.trim(),
        ownerName: payload.ownerName.trim(),
        storeType: payload.storeType,
        municipality: payload.municipality,
        storeAddress: formattedAddress,
        storePhone: payload.storePhone?.trim() || '',
        planMode: payload.planMode,
        assistedOnboarding: payload.assistedOnboarding,
        acceptedPrivacyPolicy: payload.acceptedPrivacyPolicy,
        hasCompletedOnboarding: true,
        onboardedAt: now,
        lastSyncedAt: now,
      });

      if (payload.inventoryMode === 'sample') {
        await db.products.bulkAdd(buildSampleProducts(now));
      } else if (payload.quickProducts && payload.quickProducts.length > 0) {
        const validItems = payload.quickProducts
          .filter((item) => item.name.trim().length > 0 && item.sellingPrice > 0)
          .slice(0, 3);
        if (validItems.length > 0) {
          const toInsert: Omit<Product, 'id'>[] = validItems.map((item, idx) => ({
            name: item.name.trim(),
            sku: `PRD-00${idx + 1}`,
            barcode: `48000000010${idx + 1}`,
            category: item.category || PRODUCT_CATEGORIES[0],
            costPrice: Math.max(1, Math.round(item.sellingPrice * 0.8 * 100) / 100),
            sellingPrice: item.sellingPrice,
            stock: Math.max(0, item.stock),
            lowStockThreshold: 5,
            unit: item.unit?.trim() || 'pcs',
            updatedAt: now,
          }));
          await db.products.bulkAdd(toInsert);
        }
      }
    }
  );
}

export async function seedDemoStore(): Promise<void> {
  const now = Date.now();
  const initialProducts = buildSampleProducts(now);

  await db.products.clear();
  await db.sales.clear();
  await db.customers.clear();
  await db.utangTransactions.clear();

  await db.settings.put({
    key: 'store',
    storeName: 'Aling Nena Tindahan & Mini-Mart',
    ownerName: 'Aling Nena',
    storeType: 'Sari-Sari Store',
    municipality: 'Naawan',
    storeAddress: 'Poblacion, Naawan, Misamis Oriental',
    storePhone: '0917-555-0192',
    planMode: 'pro',
    assistedOnboarding: false,
    acceptedPrivacyPolicy: true,
    hasCompletedOnboarding: true,
    onboardedAt: now,
    lastSyncedAt: now - 1000 * 60 * 4,
  });

  const productIds = (await db.products.bulkAdd(initialProducts, { allKeys: true })) as number[];

  const addDaysIso = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const initialCustomers: Omit<Customer, 'id'>[] = [
    {
      name: 'Aling Marites Santos',
      phone: '0917-234-8821',
      address: 'Blk 4 Lot 9 Sampaguita St.',
      creditLimit: 1500,
      balance: 485,
      dueDate: addDaysIso(5),
      notes: 'Pays every 15th & 30th',
      createdAt: now - 1000 * 60 * 60 * 24 * 20,
    },
    {
      name: 'Kuya Jun Dela Cruz',
      phone: '0928-441-1903',
      address: 'Tricycle TODA Terminal',
      creditLimit: 800,
      balance: 720,
      dueDate: addDaysIso(-2),
      notes: 'Regular coffee & hardware suki',
      createdAt: now - 1000 * 60 * 60 * 24 * 15,
    },
    {
      name: 'Ate Grace Mendoza',
      phone: '0915-882-3310',
      address: 'Purok 2, Maligaya Rd.',
      creditLimit: 2000,
      balance: 260,
      dueDate: addDaysIso(10),
      notes: 'Carinderia owner — bulk condiments',
      createdAt: now - 1000 * 60 * 60 * 24 * 10,
    },
    {
      name: 'Mang Ben Reyes',
      phone: '0906-719-5540',
      address: 'Blk 2 Lot 3 Narra St.',
      creditLimit: 1000,
      balance: 0,
      dueDate: addDaysIso(14),
      notes: 'Good payer',
      createdAt: now - 1000 * 60 * 60 * 24 * 8,
    },
  ];

  const customerIds = (await db.customers.bulkAdd(initialCustomers, { allKeys: true })) as number[];

  // Seed realistic utang ledger entries
  await db.utangTransactions.bulkAdd([
    {
      customerId: customerIds[0],
      type: 'credit',
      amount: 685,
      balanceAfter: 685,
      receiptNo: 'TC-261209-1042',
      itemsSummary: 'Coca-Cola 1.5L (2), Lucky Me! Pancit Canton (6), Silver Swan Soy Sauce 1L (1), Bear Brand Swak (10)',
      note: 'Weekly groceries',
      createdAt: now - 1000 * 60 * 60 * 24 * 4,
    },
    {
      customerId: customerIds[0],
      type: 'payment',
      amount: 200,
      balanceAfter: 485,
      paymentMethod: 'Cash',
      note: 'Partial payment',
      createdAt: now - 1000 * 60 * 60 * 24 * 2,
    },
    {
      customerId: customerIds[1],
      type: 'credit',
      amount: 720,
      balanceAfter: 720,
      receiptNo: 'TC-261207-4811',
      itemsSummary: 'Common Wire Nails 2" (5), Vulcaseal Sealant 75ml (4), Kopiko Black 3-in-1 (15)',
      note: 'Roof repair supplies + coffee',
      createdAt: now - 1000 * 60 * 60 * 24 * 6,
    },
    {
      customerId: customerIds[2],
      type: 'credit',
      amount: 260,
      balanceAfter: 260,
      receiptNo: 'TC-261211-3309',
      itemsSummary: 'Silver Swan Soy Sauce 1L (2), Datu Puti Vinegar 1L (2), Century Tuna (1)',
      note: 'Carinderia restock',
      createdAt: now - 1000 * 60 * 60 * 24 * 2,
    },
  ]);

  // Seed recent 6-day sales history so Dashboard Recharts & KPIs are populated immediately
  const dayMs = 1000 * 60 * 60 * 24;
  const makeSale = (
    daysAgo: number,
    hoursOffset: number,
    receiptNo: string,
    itemsIdxQty: Array<[number, number]>,
    paymentMethod: PaymentMethod,
    synced: number,
    customerId?: number,
    customerName?: string
  ): Omit<Sale, 'id'> => {
    const items: SaleItem[] = itemsIdxQty.map(([idx, qty]) => {
      const p = initialProducts[idx];
      return {
        productId: productIds[idx],
        name: p.name,
        qty,
        unitPrice: p.sellingPrice,
        costPrice: p.costPrice,
        subtotal: p.sellingPrice * qty,
      };
    });
    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const totalCost = items.reduce((s, i) => s + i.costPrice * i.qty, 0);
    const tendered = paymentMethod === 'Cash' ? Math.ceil(subtotal / 50) * 50 : paymentMethod === 'GCash/Maya' ? subtotal : 0;
    const change = paymentMethod === 'Cash' ? Math.max(0, tendered - subtotal) : 0;
    return {
      receiptNo,
      items,
      subtotal,
      total: subtotal,
      totalCost,
      paymentMethod,
      amountTendered: tendered,
      change,
      customerId,
      customerName,
      synced,
      createdAt: now - daysAgo * dayMs - hoursOffset * 1000 * 60 * 60,
    };
  };

  const sampleSales: Omit<Sale, 'id'>[] = [
    makeSale(5, 3, 'TC-261208-1001', [[0, 6], [2, 10], [6, 2]], 'Cash', 1),
    makeSale(5, 1, 'TC-261208-1002', [[4, 2], [8, 3], [12, 4]], 'GCash/Maya', 1),
    makeSale(4, 4, 'TC-261209-1042', [[6, 2], [0, 6], [4, 1], [3, 10]], 'Utang', 1, customerIds[0], initialCustomers[0].name),
    makeSale(4, 2, 'TC-261209-1088', [[7, 5], [10, 8], [1, 4]], 'Cash', 1),
    makeSale(3, 5, 'TC-261210-2015', [[9, 4], [8, 4], [2, 12], [3, 8]], 'Cash', 1),
    makeSale(3, 2, 'TC-261210-2099', [[13, 3], [12, 6]], 'GCash/Maya', 1),
    makeSale(2, 4, 'TC-261211-3309', [[4, 2], [5, 2], [8, 1]], 'Utang', 1, customerIds[2], initialCustomers[2].name),
    makeSale(2, 1, 'TC-261211-3410', [[6, 4], [0, 10], [2, 15]], 'Cash', 1),
    makeSale(1, 5, 'TC-261212-4102', [[0, 8], [1, 6], [3, 12], [6, 3]], 'Cash', 1),
    makeSale(1, 2, 'TC-261212-4220', [[9, 3], [11, 4], [12, 5]], 'GCash/Maya', 1),
    // Today's sales
    makeSale(0, 2, 'TC-261213-5001', [[0, 5], [2, 8], [6, 2]], 'Cash', 1),
    makeSale(0, 1, 'TC-261213-5002', [[8, 3], [9, 2], [4, 2], [7, 4]], 'GCash/Maya', 0),
    makeSale(0, 0.3, 'TC-261213-5003', [[3, 6], [10, 5], [12, 3]], 'Cash', 0),
  ];

  await db.sales.bulkAdd(sampleSales);
}
