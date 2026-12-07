import React, { useEffect, useState } from 'react';
import { Clock, Flame, Minus, Plus, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { MenuItem, SelectedCustomization } from '../../types/domain';
import { formatCurrency } from '../../utils/formatters';

interface MenuItemModalProps {
  item: MenuItem | null;
  currencySymbol: string;
  onClose: () => void;
  onAddToCart: (
    item: MenuItem,
    quantity: number,
    customizations: SelectedCustomization[],
    instructions: string,
  ) => void;
}

export const MenuItemModal: React.FC<MenuItemModalProps> = ({
  item,
  currencySymbol,
  onClose,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    setQuantity(1);
    setSelectedIds([]);
    setInstructions('');
  }, [item?.id]);

  if (!item) return null;

  const selectedCustomizations: SelectedCustomization[] = item.customizations.filter((c) =>
    selectedIds.includes(c.id),
  );
  const customizationDelta = selectedCustomizations.reduce((s, c) => s + c.priceDelta, 0);
  const lineTotal = (item.price + customizationDelta) * quantity;

  const toggleChoice = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-espresso-950/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.98 }}
          transition={{ duration: 0.25 }}
          className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-cream-50 shadow-2xl border border-amber-200/50"
        >
          {/* Image Header */}
          <div className="relative h-60 sm:h-72 shrink-0 overflow-hidden bg-espresso-900">
            <img
              src={item.image}
              alt={item.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso-950/85 via-espresso-950/20 to-transparent" />
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-espresso-950/70 text-cream-50 backdrop-blur-md hover:bg-espresso-900"
              aria-label="Close dish details"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
              <div>
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
                      item.isVeg
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                        : 'bg-rose-950/80 text-rose-200 border border-rose-500/40'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        item.isVeg ? 'bg-emerald-400' : 'bg-rose-400'
                      }`}
                    />
                    {item.isVeg ? 'Vegetarian' : 'Chef Non-Veg'}
                  </span>
                  {item.isBestseller && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-espresso-950">
                      <Sparkles className="h-3 w-3" /> Bestseller
                    </span>
                  )}
                </div>
                <h3 className="font-display text-2xl font-bold text-cream-50 leading-tight">
                  {item.name}
                </h3>
              </div>
              <span className="shrink-0 rounded-xl bg-cream-50 px-3 py-1.5 text-base font-extrabold text-espresso-950 shadow-md">
                {formatCurrency(item.price, currencySymbol)}
              </span>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            <div className="flex items-center gap-4 text-xs font-medium text-espresso-800/75">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-600" />
                Prep time ~{item.prepTimeMinutes} mins
              </span>
              {item.calories && (
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-orange-500" />
                  {item.calories} kcal
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-espresso-900/85">{item.description}</p>

            {item.customizations.length > 0 && (
              <div>
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-espresso-800/70">
                  Customize Your Dish
                </h4>
                <div className="space-y-2">
                  {item.customizations.map((choice) => {
                    const checked = selectedIds.includes(choice.id);
                    return (
                      <label
                        key={choice.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 transition ${
                          checked
                            ? 'border-forest-800 bg-forest-900/5'
                            : 'border-stone-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleChoice(choice.id)}
                            className="h-4 w-4 rounded border-stone-300 text-forest-800 focus:ring-forest-700"
                          />
                          <span className="text-sm font-medium text-charcoal-950">
                            {choice.label}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-forest-800">
                          {choice.priceDelta > 0
                            ? `+${formatCurrency(choice.priceDelta, currencySymbol)}`
                            : 'Included'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-espresso-800/70">
                Kitchen Notes / Allergies
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Extra crispy, sauce on the side, no garlic..."
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-charcoal-950 placeholder:text-stone-400 focus:border-forest-800 focus:outline-none"
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="border-t border-stone-200 bg-white px-5 py-4 flex items-center justify-between gap-4">
            <div className="inline-flex items-center rounded-xl border border-stone-200 bg-cream-50 p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-charcoal-900 hover:bg-white"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-bold text-charcoal-950">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-charcoal-900 hover:bg-white"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!item.available}
              onClick={() => {
                onAddToCart(item, quantity, selectedCustomizations, instructions);
                onClose();
              }}
              className="flex-1 rounded-xl bg-forest-900 px-5 py-3 text-sm font-bold text-cream-50 shadow-lg shadow-forest-950/20 transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {item.available
                ? `Add to Order • ${formatCurrency(lineTotal, currencySymbol)}`
                : 'Currently Sold Out'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

