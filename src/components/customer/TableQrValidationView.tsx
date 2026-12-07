import React from 'react';
import { QrCode, ShieldAlert, Ban } from 'lucide-react';
import type { TableInfo, TadkaDatabase } from '../../types/domain';
import { CafeDelightLogo } from '../brand/CafeDelightLogo';

export type QrValidationResult =
  | { status: 'valid'; table: TableInfo }
  | { status: 'invalid' }
  | { status: 'inactive'; table: TableInfo };

export function validateTableQr(
  db: TadkaDatabase,
  tableToken: string | undefined,
  searchParams: URLSearchParams,
): QrValidationResult {
  if (!tableToken || !db.settings.restaurantId) {
    return { status: 'invalid' };
  }

  const queryRestaurantId = searchParams.get('r');
  if (queryRestaurantId && queryRestaurantId !== db.settings.restaurantId) {
    return { status: 'invalid' };
  }

  const table = db.tables.find((t) => t.token === tableToken);
  if (!table) {
    return { status: 'invalid' };
  }

  const queryTableId = searchParams.get('t');
  if (queryTableId && queryTableId !== table.id) {
    return { status: 'invalid' };
  }

  if (!table.isActive) {
    return { status: 'inactive', table };
  }

  return { status: 'valid', table };
}

interface TableQrValidationViewProps {
  reason: 'invalid' | 'inactive';
  restaurantName: string;
  tableLabel?: string;
}

export const TableQrValidationView: React.FC<TableQrValidationViewProps> = ({
  reason,
  restaurantName,
  tableLabel,
}) => {
  const isInactive = reason === 'inactive';

  return (
    <div className="min-h-screen bg-gradient-to-br from-espresso-950 via-espresso-900 to-[#2b170b] text-cream-50 flex flex-col items-center justify-center px-5 py-12">
      <div className="mb-8">
        <CafeDelightLogo variant="light" name={restaurantName} />
      </div>

      <div className="w-full max-w-md rounded-3xl border border-amber-400/25 bg-espresso-950/85 p-8 text-center shadow-2xl backdrop-blur-md">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border ${
            isInactive
              ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
          }`}
        >
          {isInactive ? <Ban className="h-8 w-8" /> : <ShieldAlert className="h-8 w-8" />}
        </div>

        <h1 className="mt-5 font-display text-3xl font-bold text-cream-50">
          {isInactive ? 'Table Unavailable' : 'Invalid QR Code'}
        </h1>

        {isInactive && tableLabel && (
          <p className="mt-2 inline-block rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-200">
            {tableLabel}
          </p>
        )}

        <p className="mt-3 text-sm leading-relaxed text-cream-200/85">
          {isInactive
            ? 'This table is currently unavailable. Please contact restaurant staff.'
            : 'Please scan the QR code placed on your restaurant table or ask the staff for assistance.'}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-cream-200/75">
          <QrCode className="h-4 w-4 text-amber-300 shrink-0" />
          <span>Point your phone camera at the table tent QR code to open your menu.</span>
        </div>
      </div>

      <p className="mt-8 text-xs text-cream-200/45">
        {restaurantName} • Powered by Tadka Table
      </p>
    </div>
  );
};

