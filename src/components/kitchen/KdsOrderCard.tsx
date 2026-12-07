import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  Eye,
  Flame,
  Zap,
} from 'lucide-react';
import type { Order, OrderStatus } from '../../types/domain';
import { formatClockTime } from '../../utils/formatters';

interface KdsOrderCardProps {
  order: Order;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onTogglePriority: (orderId: string) => void;
  onViewDetails: (order: Order) => void;
}

const STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    headerBg: string;
    badgeCls: string;
    nextStatus?: OrderStatus;
    nextLabel?: string;
    btnCls?: string;
  }
> = {
  received: {
    label: 'NEW ORDER',
    headerBg: 'bg-rose-600 text-white',
    badgeCls: 'bg-rose-100 text-rose-800',
    nextStatus: 'queued',
    nextLabel: 'Accept Order',
    btnCls: 'bg-charcoal-950 text-white hover:bg-charcoal-800',
  },
  queued: {
    label: 'QUEUED',
    headerBg: 'bg-amber-500 text-espresso-950',
    badgeCls: 'bg-amber-100 text-amber-900',
    nextStatus: 'cooking',
    nextLabel: 'Start Preparing',
    btnCls: 'bg-orange-600 text-white hover:bg-orange-700',
  },
  cooking: {
    label: 'COOKING',
    headerBg: 'bg-orange-600 text-white',
    badgeCls: 'bg-orange-100 text-orange-900',
    nextStatus: 'ready',
    nextLabel: 'Mark as Ready',
    btnCls: 'bg-emerald-600 text-white hover:bg-emerald-700',
  },
  ready: {
    label: 'READY',
    headerBg: 'bg-emerald-600 text-white',
    badgeCls: 'bg-emerald-100 text-emerald-900',
    nextStatus: 'served',
    nextLabel: 'Mark as Served',
    btnCls: 'bg-forest-900 text-cream-50 hover:bg-forest-800',
  },
  served: {
    label: 'COMPLETED',
    headerBg: 'bg-stone-600 text-white',
    badgeCls: 'bg-stone-200 text-stone-700',
  },
};

export const KdsOrderCard: React.FC<KdsOrderCardProps> = ({
  order,
  onAdvanceStatus,
  onTogglePriority,
  onViewDetails,
}) => {
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 1000)),
  );

  useEffect(() => {
    if (order.status === 'served') return;
    const id = window.setInterval(() => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 1000)),
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [order.createdAt, order.status]);

  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isOverdue = mins >= 15 && order.status !== 'served';

  const meta = STATUS_META[order.status];

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white text-charcoal-950 shadow-lg transition ${
        order.priority === 'rush' && order.status !== 'served'
          ? 'ring-2 ring-rose-500 border-rose-400'
          : 'border-stone-200'
      }`}
    >
      {/* Color-Coded Status Header */}
      <div className={`flex items-center justify-between px-4 py-3 ${meta.headerBg}`}>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-lg font-extrabold tracking-tight">
            {order.orderNumber}
          </span>
          <span className="rounded-md bg-black/20 px-2 py-0.5 text-xs font-bold uppercase">
            T{order.tableNumber}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-extrabold tracking-wider uppercase">
            {meta.label}
          </span>
        </div>
      </div>

      {/* Meta Strip: Time, Timer, Order Type & Priority */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-100 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-stone-700">{order.orderType}</span>
          <span className="text-stone-400">•</span>
          <span className="text-stone-500">{formatClockTime(order.createdAt)}</span>
        </div>

        <div className="flex items-center gap-2">
          {order.status !== 'served' && (
            <button
              type="button"
              onClick={() => onTogglePriority(order.id)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase transition ${
                order.priority === 'rush'
                  ? 'bg-rose-600 text-white'
                  : 'bg-stone-200 text-stone-600 hover:bg-rose-100 hover:text-rose-700'
              }`}
              title="Toggle Rush Priority"
            >
              <Zap className="h-3 w-3" />
              {order.priority === 'rush' ? 'RUSH' : 'Normal'}
            </button>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
              isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-white text-charcoal-900 border border-stone-200'
            }`}
          >
            <Clock className="h-3 w-3" />
            {timerStr}
          </span>
        </div>
      </div>

      {/* Items List (Large Readable Typography) */}
      <div className="flex-1 space-y-2.5 p-4">
        {order.items.map((item, idx) => (
          <div
            key={`${item.menuItemId}-${idx}`}
            className="rounded-xl border border-stone-100 bg-stone-50/80 px-3 py-2.5"
          >
            <div className="flex items-start gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-charcoal-950 font-mono text-sm font-extrabold text-amber-300">
                {item.quantity}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-charcoal-950 leading-snug">
                  {item.name}
                </p>
                {item.selectedCustomizations.length > 0 && (
                  <p className="mt-0.5 text-xs font-medium text-forest-800">
                    + {item.selectedCustomizations.map((c) => c.label).join(', ')}
                  </p>
                )}
                {item.specialInstructions && (
                  <div className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-amber-100/90 px-2.5 py-1.5 text-xs font-semibold text-amber-950">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span>{item.specialInstructions}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {order.kitchenNote && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>Ticket Note: {order.kitchenNote}</span>
          </div>
        )}
      </div>

      {/* Card Actions */}
      <div className="flex items-center gap-2 border-t border-stone-200 bg-stone-50 p-3">
        <button
          type="button"
          onClick={() => onViewDetails(order)}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 text-xs font-bold text-charcoal-900 hover:bg-stone-100"
        >
          <Eye className="h-4 w-4" /> Details
        </button>

        {meta.nextStatus && meta.nextLabel ? (
          <button
            type="button"
            onClick={() => onAdvanceStatus(order.id, meta.nextStatus!)}
            className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold shadow-sm transition ${meta.btnCls}`}
          >
            <ChefHat className="h-4 w-4" />
            {meta.nextLabel}
          </button>
        ) : (
          <div className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-200 text-xs font-bold text-stone-600">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" /> Served to Table
          </div>
        )}
      </div>
    </article>
  );
};

