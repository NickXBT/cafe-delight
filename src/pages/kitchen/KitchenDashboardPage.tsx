import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  BellRing,
  Check,
  ChefHat,
  Clock,
  Columns3,
  Flame,
  LayoutGrid,
  LogOut,
  Maximize2,
  Minimize2,
  PackageX,
  PlusCircle,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTadkaStore } from '../../context/TadkaStoreContext';
import type { Order, OrderStatus, OrderType } from '../../types/domain';
import { formatClockTime, formatCurrency } from '../../utils/formatters';
import { KdsOrderCard } from '../../components/kitchen/KdsOrderCard';

type FilterTab = 'active' | OrderStatus;
type ViewMode = 'grid' | 'board';

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

const BOARD_COLUMNS: { status: OrderStatus; title: string; dotCls: string }[] = [
  { status: 'received', title: '1. New Orders', dotCls: 'bg-rose-500' },
  { status: 'queued', title: '2. Ready for Prep', dotCls: 'bg-amber-400' },
  { status: 'cooking', title: '3. Cooking Now', dotCls: 'bg-orange-500' },
  { status: 'ready', title: '4. Cooked & Ready', dotCls: 'bg-emerald-500' },
];

export const KitchenDashboardPage: React.FC = () => {
  const {
    db,
    updateOrderStatus,
    toggleOrderItemPrepared,
    updateOrderEstimatedMinutes,
    toggleOrderPriority,
    simulateIncomingOrder,
    resolveWaiterCall,
    toggleMenuItemAvailability,
    logoutKitchen,
  } = useTadkaStore();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<FilterTab>('active');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'All' | OrderType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [stockDrawerOpen, setStockDrawerOpen] = useState(false);
  const [showBatchPrep, setShowBatchPrep] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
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

  const matchingOrders = useMemo(() => {
    return db.orders
      .filter((o) => {
        if (orderTypeFilter !== 'All' && o.orderType !== orderTypeFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hasDish = o.items.some((i) => i.name.toLowerCase().includes(q));
          return (
            o.orderNumber.toLowerCase().includes(q) ||
            String(o.tableNumber).includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            hasDish
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== 'served' && b.status !== 'served') {
          if (a.priority !== b.priority) return a.priority === 'rush' ? -1 : 1;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [db.orders, orderTypeFilter, searchQuery]);

  const filteredOrders = useMemo(() => {
    return matchingOrders.filter((o) => {
      if (filter === 'active') return o.status !== 'served';
      return o.status === filter;
    });
  }, [matchingOrders, filter]);

  const batchPrepItems = useMemo(() => {
    const map = new Map<string, number>();
    db.orders
      .filter((o) => o.status === 'received' || o.status === 'queued' || o.status === 'cooking')
      .forEach((o) => {
        o.items.forEach((i) => {
          if (!i.isPrepared) {
            map.set(i.name, (map.get(i.name) ?? 0) + i.quantity);
          }
        });
      });
    return Array.from(map.entries())
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty);
  }, [db.orders]);

  if (!db.auth.kitchenAuthenticated) {
    return <Navigate to="/kitchen/login" replace />;
  }

  const selectedOrder: Order | null =
    db.orders.find((o) => o.id === selectedOrderId) ?? null;

  const pendingWaiterCalls = db.waiterCalls.filter((c) => c.status === 'pending');
  const soldOutCount = db.menuItems.filter((m) => !m.available).length;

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
    if (soundEnabled) playChime();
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
    { key: 'queued', label: 'Ready for Prep', count: counts.queued },
    { key: 'cooking', label: 'Cooking Now', count: counts.cooking },
    { key: 'ready', label: 'Cooked & Ready', count: counts.ready },
    { key: 'served', label: 'Served / Done', count: counts.served },
  ];

  return (
    <div className="min-h-screen bg-charcoal-950 text-cream-50 flex flex-col">
      {/* Top Kitchen Manager Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-charcoal-900 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-espresso-950">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {db.settings.name} — Kitchen Manager
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
              <p className="text-xs text-stone-400">
                Accept orders, track item prep, mark cooked &amp; manage kitchen stock
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-charcoal-950 px-3 py-2 font-mono text-xs font-bold text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              {nowClock.toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>

            {/* Grid vs Kanban Board toggle */}
            <div className="inline-flex rounded-xl border border-white/15 bg-charcoal-950 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  viewMode === 'grid' ? 'bg-amber-gold text-espresso-950' : 'text-stone-300'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  viewMode === 'board' ? 'bg-amber-gold text-espresso-950' : 'text-stone-300'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStockDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal-800 px-3 py-2 text-xs font-bold text-cream-100 hover:bg-charcoal-800/80"
            >
              <PackageX className="h-4 w-4 text-amber-300" />
              <span>86 / Stock</span>
              {soldOutCount > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {soldOutCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSimulateOrder}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-gold px-3.5 py-2 text-xs font-extrabold text-espresso-950 shadow-lg hover:bg-amber-warm transition"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Simulate New Order</span>
              <span className="sm:hidden">+ Order</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-charcoal-800 text-cream-100 hover:bg-charcoal-800/80"
              title={soundEnabled ? 'Mute New Order Chime' : 'Unmute New Order Chime'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4 text-stone-400" />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-charcoal-800 text-cream-100 hover:bg-charcoal-800/80"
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

        {/* Filter, Search & Order-Type Bar */}
        <div className="mx-auto mt-3 flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          {viewMode === 'grid' ? (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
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
                        active
                          ? 'bg-charcoal-950 text-amber-300'
                          : 'bg-charcoal-950/60 text-stone-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-300">
              <Flame className="h-4 w-4 text-amber-400" />
              <span>
                Live Kitchen Pipeline — {counts.received + counts.queued + counts.cooking + counts.ready} active orders
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order #, table, dish..."
                className="w-48 sm:w-56 rounded-xl border border-white/15 bg-charcoal-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <select
              value={orderTypeFilter}
              onChange={(e) => setOrderTypeFilter(e.target.value as 'All' | OrderType)}
              className="rounded-xl border border-white/15 bg-charcoal-950 px-3 py-1.5 text-xs font-bold text-cream-100"
            >
              <option value="All">All Types</option>
              <option value="Dine-In">Dine-In</option>
              <option value="Takeaway">Takeaway</option>
            </select>

            <button
              type="button"
              onClick={() => setShowBatchPrep((b) => !b)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                showBatchPrep
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/15 bg-charcoal-800 text-stone-300'
              }`}
            >
              Prep Summary ({batchPrepItems.reduce((s, x) => s + x.qty, 0)})
            </button>
          </div>
        </div>
      </header>

      {/* Batch Prep Queue Strip (Items to Cook Now) */}
      {showBatchPrep && batchPrepItems.length > 0 && (
        <div className="border-b border-white/10 bg-charcoal-900/70 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-[1600px] items-center gap-2.5 overflow-x-auto">
            <span className="shrink-0 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              All-Day Prep Queue:
            </span>
            {batchPrepItems.map((item) => (
              <span
                key={item.name}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-charcoal-950 px-2.5 py-1 text-xs"
              >
                <span className="font-mono font-extrabold text-amber-300">{item.qty}×</span>
                <span className="font-medium text-stone-200">{item.name}</span>
              </span>
            ))}
          </div>
        </div>
      )}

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

      {/* Main Workspace: Grid or 4-Column Kanban Board */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6">
        {viewMode === 'board' ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {BOARD_COLUMNS.map((col) => {
              const colOrders = matchingOrders.filter((o) => o.status === col.status);
              return (
                <section
                  key={col.status}
                  className="flex flex-col rounded-2xl border border-white/10 bg-charcoal-900/55 p-3.5"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${col.dotCls}`} />
                      <h2 className="text-sm font-extrabold text-white">{col.title}</h2>
                    </div>
                    <span className="rounded-md bg-charcoal-950 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                      {colOrders.length}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {colOrders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-stone-500">
                        No orders here
                      </div>
                    ) : (
                      colOrders.map((order) => (
                        <KdsOrderCard
                          key={order.id}
                          order={order}
                          onAdvanceStatus={updateOrderStatus}
                          onToggleItemPrepared={toggleOrderItemPrepared}
                          onTogglePriority={toggleOrderPriority}
                          onViewDetails={(o) => setSelectedOrderId(o.id)}
                        />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        ) : filteredOrders.length === 0 ? (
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
                onToggleItemPrepared={toggleOrderItemPrepared}
                onTogglePriority={toggleOrderPriority}
                onViewDetails={(o) => setSelectedOrderId(o.id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Order Details & Full Control Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedOrderId(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 text-charcoal-950 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-extrabold text-charcoal-950">
                    {selectedOrder.orderNumber}
                  </span>
                  <span className="rounded-full bg-forest-900 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    Table {String(selectedOrder.tableNumber).padStart(2, '0')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {selectedOrder.customerName} • {selectedOrder.orderType} •{' '}
                  {formatClockTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Direct Kitchen Stage Controls */}
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Set Kitchen Status
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {(
                  [
                    { key: 'received', label: 'New' },
                    { key: 'queued', label: 'Ready Prep' },
                    { key: 'cooking', label: 'Cooking' },
                    { key: 'ready', label: 'Cooked' },
                    { key: 'served', label: 'Served' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => updateOrderStatus(selectedOrder.id, st.key)}
                    className={`rounded-xl py-2 text-xs font-bold transition ${
                      selectedOrder.status === st.key
                        ? 'bg-charcoal-950 text-amber-300 shadow'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Prep ETA Adjuster */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-stone-600">
                Estimated Prep Time:{' '}
                <strong className="text-charcoal-950">{selectedOrder.estimatedMinutes} mins</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateOrderEstimatedMinutes(
                      selectedOrder.id,
                      selectedOrder.estimatedMinutes - 5,
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-bold hover:bg-stone-100"
                >
                  -5m
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateOrderEstimatedMinutes(
                      selectedOrder.id,
                      selectedOrder.estimatedMinutes + 5,
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-bold hover:bg-stone-100"
                >
                  +5m
                </button>
              </div>
            </div>

            {/* Items Checklist */}
            <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
              {selectedOrder.items.map((item, idx) => (
                <div
                  key={`${item.menuItemId}-${idx}`}
                  onClick={() => toggleOrderItemPrepared(selectedOrder.id, idx)}
                  className={`cursor-pointer flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    item.isPrepared
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-stone-200 bg-stone-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={Boolean(item.isPrepared)}
                      onChange={() => {}}
                      className="mt-1 h-4 w-4 rounded text-emerald-600"
                    />
                    <div>
                      <p className={`font-bold ${item.isPrepared ? 'line-through text-stone-500' : ''}`}>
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
                {selectedOrder.paymentMethod} • {selectedOrder.paymentStatus}
              </span>
              <span className="font-extrabold text-charcoal-950">
                {formatCurrency(selectedOrder.total, db.settings.currencySymbol)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 86 / Kitchen Dish Stock Drawer */}
      {stockDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setStockDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-charcoal-900 text-cream-50 shadow-2xl border-l border-white/10">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Kitchen Stock (86 List)
                </h2>
                <p className="text-xs text-stone-400">
                  Mark sold-out items — customer QR menus update immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockDrawerOpen(false)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {db.menuItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-charcoal-950 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{item.name}</p>
                    <p className="text-[11px] text-stone-400">{item.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMenuItemAvailability(item.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                      item.available
                        ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                        : 'bg-rose-500/25 text-rose-200 hover:bg-rose-500/35'
                    }`}
                  >
                    {item.available ? 'In Stock' : '86 / Sold Out'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
