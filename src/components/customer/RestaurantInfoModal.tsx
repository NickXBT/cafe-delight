import React from 'react';
import { Clock, Mail, MapPin, Phone, Wifi, X } from 'lucide-react';
import type { RestaurantSettings } from '../../types/domain';
import { CafeDelightLogo } from '../brand/CafeDelightLogo';

interface RestaurantInfoModalProps {
  open: boolean;
  settings: RestaurantSettings;
  tableNumber: number;
  onClose: () => void;
}

export const RestaurantInfoModal: React.FC<RestaurantInfoModalProps> = ({
  open,
  settings,
  tableNumber,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-espresso-950/75 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-amber-200/40 bg-cream-50 p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <CafeDelightLogo variant="dark" name={settings.name} />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-stone-600">{settings.tagline}</p>

        <div className="mt-5 space-y-3 rounded-2xl border border-stone-200 bg-white p-4 text-sm text-charcoal-900">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 text-forest-800 shrink-0" />
            <span>{settings.address}</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-forest-800 shrink-0" />
            <span>{settings.openingHours}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="h-4 w-4 text-forest-800 shrink-0" />
            <span>{settings.phone}</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-forest-800 shrink-0" />
            <span>{settings.email}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-cream-100 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-espresso-900">
              <Wifi className="h-3.5 w-3.5 text-amber-700" /> Guest Wi-Fi
            </span>
            <span className="font-mono font-semibold text-forest-900">{settings.wifiPassword}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
          <span>Active QR Table: #{tableNumber}</span>
          <span>Powered by Tadka Table</span>
        </div>
      </div>
    </div>
  );
};

