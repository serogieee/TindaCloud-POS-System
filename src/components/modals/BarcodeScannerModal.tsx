import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, Keyboard, AlertCircle, ScanBarcode } from 'lucide-react';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
}

const DEMO_BARCODES = [
  { label: 'Lucky Me! Calamansi', code: '4807770270017' },
  { label: 'Kopiko Black 3-in-1', code: '8996001600269' },
  { label: 'Coca-Cola 1.5L', code: '5449000000996' },
  { label: 'Wire Nails 2"', code: '2000001002001' },
];

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
}) => {
  const reactId = useId().replace(/:/g, '');
  const readerId = `tindacloud-qr-reader-${reactId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setCameraError(null);
    setIsStarting(true);

    const startScanner = async () => {
      try {
        const scanner = new Html5Qrcode(readerId);
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 240, height: 140 },
          },
          (decodedText) => {
            if (!cancelled) {
              onScan(decodedText.trim());
              onClose();
            }
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
        if (!cancelled) {
          setIsStarting(false);
        }
      } catch (err) {
        if (!cancelled) {
          setIsStarting(false);
          const msg =
            err instanceof Error
              ? err.message
              : 'Camera access unavailable or denied.';
          setCameraError(msg);
        }
      }
    };

    const timer = window.setTimeout(startScanner, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        instance
          .stop()
          .then(() => instance.clear())
          .catch(() => {
            // Ignore cleanup errors if camera never started
          });
      }
    };
  }, [isOpen, onClose, onScan, readerId]);

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onScan(manualCode.trim());
    setManualCode('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#132652] text-white">
          <div className="flex items-center gap-2">
            <ScanBarcode className="w-5 h-5 text-blue-300" />
            <h3 className="font-bold text-sm sm:text-base">
              Pro Barcode / QR Scanner
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Camera Viewport */}
          <div className="relative rounded-xl overflow-hidden bg-slate-950 min-h-[220px] flex items-center justify-center">
            <div id={readerId} className="w-full" />
            {isStarting && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-2 bg-slate-950/80">
                <Camera className="w-7 h-7 animate-pulse text-teal-400" />
                <span className="text-xs font-medium">
                  Starting camera scanner...
                </span>
              </div>
            )}
            {cameraError && (
              <div className="p-5 text-center text-slate-300 space-y-2">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-sm font-semibold text-white">
                  Camera Not Available
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {cameraError}. Use a USB barcode scanner or type/simulate a
                  barcode below.
                </p>
              </div>
            )}
          </div>

          {/* Manual Entry / USB Scanner Input */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5" />
              Manual or USB Barcode Input
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="e.g. 4807770270017"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="px-4 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
              >
                Scan
              </button>
            </div>
          </form>

          {/* Quick Demo Barcodes for Testing */}
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Quick Demo Scan (Seeded Items)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_BARCODES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    onScan(item.code);
                    onClose();
                  }}
                  className="text-left px-3 py-2 rounded-xl border border-blue-100 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {item.label}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    {item.code}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
