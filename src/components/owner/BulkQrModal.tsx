import React, { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Printer, RefreshCw, X } from 'lucide-react';
import type { TableInfo } from '../../types/domain';
import { buildTableQrUrl, exportBrandedQrPng } from '../../utils/qrTokens';

interface BulkQrModalProps {
  open: boolean;
  tables: TableInfo[];
  restaurantId: string;
  restaurantName: string;
  customBaseUrl?: string;
  onClose: () => void;
  onRegenerateAll: () => void;
}

export const BulkQrModal: React.FC<BulkQrModalProps> = ({
  open,
  tables,
  restaurantId,
  restaurantName,
  customBaseUrl,
  onClose,
  onRegenerateAll,
}) => {
  const gridRef = useRef<HTMLDivElement>(null);
  const [confirmRegen, setConfirmRegen] = useState(false);

  if (!open) return null;

  const handleDownloadAll = () => {
    const cards = gridRef.current?.querySelectorAll('[data-table-id]');
    if (!cards) return;
    cards.forEach((card, index) => {
      const tableId = card.getAttribute('data-table-id');
      const table = tables.find((t) => t.id === tableId);
      const canvas = card.querySelector('canvas');
      if (!table || !canvas) return;
      window.setTimeout(() => {
        exportBrandedQrPng(canvas, {
          restaurantName,
          tableLabel: table.label,
          zone: table.zone,
          token: table.token,
          filename: `${restaurantId}-${table.token}-qr.png`,
        });
      }, index * 180);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/55 backdrop-blur-xs no-print" />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-espresso-950">
              All Table QR Codes ({tables.length})
            </h2>
            <p className="text-xs text-stone-500">
              Download individual branded PNGs or print the complete table tent sheet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!confirmRegen ? (
              <button
                type="button"
                onClick={() => setConfirmRegen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate All
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs">
                <span className="font-bold text-rose-800">Invalidate old QRs?</span>
                <button
                  type="button"
                  onClick={() => {
                    onRegenerateAll();
                    setConfirmRegen(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRegen(false)}
                  className="rounded-lg px-2 py-1 font-semibold text-stone-600"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-charcoal-900 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" /> Download All PNGs
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-4 py-2 text-xs font-bold text-cream-50 hover:bg-forest-800"
            >
              <Printer className="h-3.5 w-3.5" /> Print Sheet
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Grid */}
        <div ref={gridRef} className="flex-1 overflow-y-auto bg-stone-50 p-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => {
              const url = buildTableQrUrl(table, restaurantId, customBaseUrl);
              return (
                <div
                  key={table.id}
                  data-table-id={table.id}
                  className="flex flex-col items-center rounded-2xl border-2 border-forest-900/15 bg-cream-50 p-5 text-center shadow-xs break-inside-avoid"
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-forest-800">
                    {restaurantName}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-bold text-espresso-950">
                    {table.label}
                  </h3>
                  <p className="text-[11px] font-medium text-stone-500">
                    {table.zone} • {table.capacity} Seats
                  </p>

                  <div className="mt-3 rounded-2xl border border-amber-400/40 bg-white p-3">
                    <QRCodeCanvas
                      value={url}
                      size={164}
                      bgColor="#ffffff"
                      fgColor="#113226"
                      level="H"
                    />
                  </div>

                  <p className="mt-2.5 text-[10px] font-bold uppercase tracking-widest text-forest-900">
                    Scan to Order
                  </p>
                  <p className="mt-1 max-w-full truncate font-mono text-[10px] text-stone-400">
                    {table.token}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

