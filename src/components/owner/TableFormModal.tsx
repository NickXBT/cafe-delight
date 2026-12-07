import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { TableInfo } from '../../types/domain';

interface TableFormModalProps {
  open: boolean;
  editingTable: TableInfo | null;
  nextNumber: number;
  onClose: () => void;
  onSave: (
    data: Omit<TableInfo, 'id' | 'token' | 'restaurantId' | 'qrGeneratedAt'>,
    existingId?: string,
  ) => void;
}

export const TableFormModal: React.FC<TableFormModalProps> = ({
  open,
  editingTable,
  nextNumber,
  onClose,
  onSave,
}) => {
  const [number, setNumber] = useState(String(nextNumber));
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [zone, setZone] = useState<TableInfo['zone']>('Main Dining');
  const [status, setStatus] = useState<TableInfo['status']>('available');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (editingTable) {
      setNumber(String(editingTable.number));
      setLabel(editingTable.label);
      setCapacity(String(editingTable.capacity));
      setZone(editingTable.zone);
      setStatus(editingTable.status);
      setIsActive(editingTable.isActive);
    } else {
      setNumber(String(nextNumber));
      setLabel(`Table ${String(nextNumber).padStart(2, '0')}`);
      setCapacity('4');
      setZone('Main Dining');
      setStatus('available');
      setIsActive(true);
    }
  }, [editingTable, nextNumber, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(1, Number(number) || nextNumber);
    onSave(
      {
        number: num,
        label: label.trim() || `Table ${String(num).padStart(2, '0')}`,
        capacity: Math.max(1, Number(capacity) || 2),
        zone,
        status,
        isActive,
      },
      editingTable?.id,
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-xs" />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-stone-200"
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <h3 className="font-display text-xl font-bold text-charcoal-950">
            {editingTable ? 'Edit Table' : 'Add Restaurant Table'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">Table Number</label>
              <input
                type="number"
                min={1}
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-forest-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">Seating Capacity</label>
              <input
                type="number"
                min={1}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-forest-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">Display Label</label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-forest-800 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">Zone</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as TableInfo['zone'])}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm"
              >
                <option value="Main Dining">Main Dining</option>
                <option value="Window Booth">Window Booth</option>
                <option value="Garden Patio">Garden Patio</option>
                <option value="Chef Counter">Chef Counter</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-600">Seating Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TableInfo['status'])}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm"
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-charcoal-950">QR Ordering Active</p>
              <p className="text-[11px] text-stone-500">
                Inactive tables show an unavailable notice when scanned
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded text-forest-800"
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-xs font-bold text-stone-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-forest-900 px-5 py-2.5 text-xs font-bold text-cream-50 hover:bg-forest-800"
          >
            {editingTable ? 'Save Table' : 'Create Table & QR'}
          </button>
        </div>
      </form>
    </div>
  );
};
