import React from 'react';
import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { Sale, StoreSettings } from '../../db/db';
import { formatDateTime, formatPeso } from '../../utils/format';

interface ReceiptModalProps {
  sale: Sale | null;
  storeSettings?: StoreSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  sale,
  storeSettings,
  onClose,
}) => {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0D1B3E]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-blue-100 my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#132652] text-white">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-blue-300" />
            <h3 className="font-bold text-sm sm:text-base">
              Transaction Completed
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thermal Receipt Body */}
        <div className="p-5 bg-slate-50 max-h-[65vh] overflow-y-auto">
          <div
            id="thermal-receipt"
            className="bg-white border border-dashed border-slate-300 rounded-xl p-5 font-mono text-xs text-slate-800 shadow-xs"
          >
            {/* Store Header */}
            <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
              <p className="text-sm font-bold uppercase tracking-wide text-slate-900">
                {storeSettings?.storeName || 'TindaCloud POS Store'}
              </p>
              {storeSettings?.storeType && (
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {storeSettings.storeType}
                </p>
              )}
              <p className="text-[11px] text-slate-600 mt-0.5">
                {storeSettings?.storeAddress ||
                  (storeSettings?.municipality
                    ? `${storeSettings.municipality}, Misamis Oriental`
                    : 'Northern Mindanao, Philippines')}
              </p>
              {storeSettings?.storePhone && (
                <p className="text-[11px] text-slate-600">
                  Tel: {storeSettings.storePhone}
                </p>
              )}
              <p className="text-[10px] text-slate-400 mt-1">
                OFFICIAL DIGITAL RECEIPT
              </p>
            </div>

            {/* Meta Info */}
            <div className="space-y-1 border-b border-dashed border-slate-300 pb-3 mb-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt #:</span>
                <span className="font-bold">{sale.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{formatDateTime(sale.createdAt)}</span>
              </div>
              {storeSettings?.ownerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Cashier:</span>
                  <span className="font-semibold">{storeSettings.ownerName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Payment:</span>
                <span className="font-bold uppercase">{sale.paymentMethod}</span>
              </div>
              {sale.customerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Suki Customer:</span>
                  <span className="font-bold">{sale.customerName}</span>
                </div>
              )}
              {sale.referenceNo && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Ref #:</span>
                  <span>{sale.referenceNo}</span>
                </div>
              )}
            </div>

            {/* Itemized List */}
            <div className="border-b border-dashed border-slate-300 pb-3 mb-3">
              <div className="grid grid-cols-12 text-[10px] font-bold text-slate-500 uppercase mb-1.5">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-4 text-right">Amount</span>
              </div>
              <div className="space-y-1.5">
                {sale.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-start">
                    <div className="col-span-6 pr-1">
                      <p className="font-semibold text-slate-900 leading-tight">
                        {item.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        @ {formatPeso(item.unitPrice)}
                      </p>
                    </div>
                    <span className="col-span-2 text-center">{item.qty}</span>
                    <span className="col-span-4 text-right font-semibold">
                      {formatPeso(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-0.5">
                <span>TOTAL</span>
                <span>{formatPeso(sale.total)}</span>
              </div>
              {sale.paymentMethod === 'Cash' && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>Cash Tendered</span>
                    <span>{formatPeso(sale.amountTendered)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-blue-700">
                    <span>Change (Sukli)</span>
                    <span>{formatPeso(sale.change)}</span>
                  </div>
                </>
              )}
              {sale.paymentMethod === 'GCash/Maya' && (
                <div className="flex justify-between text-slate-600">
                  <span>E-Wallet Paid</span>
                  <span>{formatPeso(sale.total)}</span>
                </div>
              )}
              {sale.paymentMethod === 'Utang' && (
                <div className="flex justify-between text-rose-700 font-semibold">
                  <span>Charged to Utang</span>
                  <span>{formatPeso(sale.total)}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="text-center border-t border-dashed border-slate-300 mt-4 pt-3 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">
                Maraming Salamat Po, Suki!
              </p>
              <p className="text-[10px] mt-0.5">
                Powered by TindaCloud POS ({storeSettings?.planMode === 'basic' ? 'Basic' : 'Pro'})
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 min-h-[46px] rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors"
          >
            New Sale
          </button>
        </div>
      </div>
    </div>
  );
};
