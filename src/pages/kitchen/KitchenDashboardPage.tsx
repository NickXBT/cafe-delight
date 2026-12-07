import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  BellRing,
  Check,
  ChefHat,
  Clock,
  LogOut,
  Maximize2,
  Minimize2,
  PlusCircle,
  Volume2,
  X,
} from 'lucide-react';
import { useTadkaStore } from '../../context/TadkaStoreContext';
import type { Order, OrderStatus } from '../../types/domain';
import { formatClockTime, formatCurrency } from '../../utils/formatters';
import { KdsOrderCard } from '../../components/kitchen/KdsOrderCard';

type FilterTab = 'active' | OrderStatus;

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore audio restrictions
  }
}

export const KitchenDashboardPage: React.FC = () => {
  const {
    db,
    updateOrderStatus,
    toggleOrderPriority,
    simulateIncomingOrder,
    resolveWaiterCall,
    logoutKitchen,
  } = useTadkaStore();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<FilterTab>('active');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowClock, setNowClock] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const counts = useMemo(() => {
    const map: Record<OrderStatus, number> = {
      received: 0,
      queued: 0,
      cooking: 0,
      ready: 0,
      served: 0,
    };
    db.orders.forEach((o) => {
      map[o.status] += 1;
    });
    return map;
  }, [db.orders]);

  const filteredOrders = useMemo(() => {
    return db.orders
      .filter((o) => {
        if (filter === 'active') return o.status !== 'served';
        return o.status === filter;
      })
      .sort((a, b) => {
        if (a.status !== 'served' && b.status !== 'served') {
          if (a.priority !== b.priority) return a.priority === 'rush' ? -1 : 1;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [db.orders, filter]);

  if (!db.auth.kitchenAuthenticated) {
    return <Navigate to="/kitchen/login" replace />;
  }

  const pendingWaiterCalls = db.waiterCalls.filter((c) => c.status === 'pending');

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  const handleSimulateOrder = () => {
    playChime();
    simulateIncomingOrder();
    setFilter('active');
  };

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    {
      key: 'active',
      label: 'All Active',
      count: counts.received + counts.queued + counts.cooking + counts.ready,
    },
    { key: 'received', label: 'New Orders', count: counts.received },
    { key: 'queued', label: 'Queued', count: counts.queued },
    { key: 'cooking', label: 'Cooking', count: counts.cooking },
    { key: 'ready', label: 'Ready', count: counts.ready },
    { key: 'served', label: 'Completed', count: counts.served },
  ];

  return (
    <div className="min-h-screen bg-charcoal-950 text-cream-50 flex flex-col">
      {/* Clean Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-charcoal-900 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-espresso-950">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {db.settings.name} — Kitchen KDS
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
              <p className="text-xs text-stone-400">
                Tadka Table Kitchen OS • Station #1
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-charcoal-950 px-3 py-2 font-mono text-xs font-bold text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              {nowClock.toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>

            <button
              type="button"
              onClick={handleSimulateOrder}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-gold px-3.5 py-2 text-xs font-extrabold text-espresso-950 shadow-lg hover:bg-amber-warm transition"
            >
              <PlusCircle className="h-4 w-4" />
              Simulate New Order
              <Volume2 className="h-3.5 w-3.5 opacity-75" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-charcoal-800 text-cream-100 hover:bg-charcoal-800/80"
              title="Toggle Full-Screen Mode"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                logoutKitchen();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-rose-500/20 hover:text-rose-200 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>

        {/* Status Filter Bar */}
        <div className="mx-auto mt-3 flex max-w-[1600px] items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white text-charcoal-950 shadow'
                    : 'bg-charcoal-800 text-stone-300 hover:bg-charcoal-800/70'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
                    active ? 'bg-charcoal-950 text-amber-300' : 'bg-charcoal-950/60 text-stone-300'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Pending Table Waiter Alerts Strip */}
      {pendingWaiterCalls.length > 0 && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <BellRing className="h-4 w-4 animate-bounce" />
              Table Requests:
            </span>
            {pendingWaiterCalls.map((call) => (
              <div
                key={call.id}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-charcoal-900 px-3 py-1 text-xs"
              >
                <span className="font-bold text-amber-300">T{call.tableNumber}</span>
                <span className="text-stone-200">{call.reason}</span>
                <button
                  type="button"
                  onClick={() => resolveWaiterCall(call.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                >
                  <Check className="h-3 w-3" /> Done
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KDS Grid */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6">
        {filteredOrders.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-dashed border-white/15 bg-charcoal-900/60 p-14 text-center">
            <ChefHat className="mx-auto h-12 w-12 text-stone-600" />
            <h2 className="mt-4 text-xl font-bold text-white">No tickets in this queue</h2>
            <p className="mt-1 text-sm text-stone-400">
              Click &ldquo;Simulate New Order&rdquo; or place an order from a Customer QR menu to watch it arrive live.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredOrders.map((order) => (
              <KdsOrderCard
                key={order.id}
                order={order}
                onAdvanceStatus={updateOrderStatus}
                onTogglePriority={toggleOrderPriority}
                onViewDetails={setSelectedOrder}
              />
            ))}
          </div>
        )}
      </main>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 text-charcoal-950 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <span className="font-mono text-xl font-extrabold text-charcoal-950">
                  {selectedOrder.orderNumber}
                </span>
                <p className="text-xs text-stone-500">
                  Table {selectedOrder.tableNumber} • {selectedOrder.customerName} •{' '}
                  {selectedOrder.orderType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 max-h-80 overflow-y-auto">
              {selectedOrder.items.map((item, idx) => (
                <div
                  key={`${item.menuItemId}-${idx}`}
                  className="flex justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-bold">
                      {item.quantity}× {item.name}
                    </p>
                    {item.selectedCustomizations.length > 0 && (
                      <p className="text-xs text-forest-800">
                        {item.selectedCustomizations.map((c) => c.label).join(', ')}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="text-xs font-semibold text-amber-800">
                        Note: {item.specialInstructions}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold">
                    {formatCurrency(
                      item.unitPrice * item.quantity,
                      db.settings.currencySymbol,
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-stone-200 pt-4 text-sm">
              <span className="text-stone-500">
                Received {formatClockTime(selectedOrder.createdAt)} • Est.{' '}
                {selectedOrder.estimatedMinutes} mins
              </span>
              <span className="font-extrabold text-charcoal-950">
                {formatCurrency(selectedOrder.total, db.settings.currencySymbol)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
