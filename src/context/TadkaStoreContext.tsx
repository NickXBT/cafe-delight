import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedDatabase } from '../services/seedData';
import { TADKA_STORAGE_KEY, tadkaRepository } from '../services/storageAdapter';
import { generateSecureTableToken } from '../utils/qrTokens';
import type {
  CartItem,
  MenuItem,
  Order,
  OrderPriority,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  RestaurantSettings,
  SelectedCustomization,
  TableInfo,
  TadkaDatabase,
  ToastMessage,
  WaiterCall,
} from '../types/domain';

interface TadkaStoreContextValue {
  db: TadkaDatabase;
  cartsByTable: Record<string, CartItem[]>;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Cart actions (per tableToken)
  getCartForTable: (tableToken: string) => CartItem[];
  addToCart: (
    tableToken: string,
    item: MenuItem,
    quantity: number,
    selectedCustomizations: SelectedCustomization[],
    specialInstructions: string,
  ) => void;
  updateCartQuantity: (tableToken: string, cartLineId: string, delta: number) => void;
  removeCartItem: (tableToken: string, cartLineId: string) => void;
  clearCart: (tableToken: string) => void;



  
  // Order actions
  placeOrder: (params: {
    tableToken: string;
    customerName: string;
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    notes?: string;
  }) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  toggleOrderItemPrepared: (orderId: string, itemIndex: number) => void;
  updateOrderEstimatedMinutes: (orderId: string, minutes: number) => void;
  toggleOrderPriority: (orderId: string) => void;
  markOrderPaymentStatus: (orderId: string, paymentStatus: PaymentStatus) => void;
  simulateIncomingOrder: () => Order;

  // Waiter calls
  requestWaiter: (tableToken: string, reason: string) => void;
  resolveWaiterCall: (callId: string) => void;

  // Menu management (Owner)
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  toggleMenuItemAvailability: (id: string) => void;

  // Table management (Owner)
  addTable: (table: Omit<TableInfo, 'id' | 'token' | 'restaurantId' | 'qrGeneratedAt'>) => void;
  updateTable: (id: string, patch: Partial<TableInfo>) => void;
  deleteTable: (id: string) => void;
  regenerateTableQr: (id: string) => TableInfo | null;
  regenerateAllTableQrs: () => void;
  toggleTableActive: (id: string) => void;

  // Settings (Owner)
  updateSettings: (patch: Partial<RestaurantSettings>) => void;

  // Auth (Demo)
  loginOwner: (id: string, password: string) => boolean;
  logoutOwner: () => void;
  loginKitchen: (id: string, password: string) => boolean;
  logoutKitchen: () => void;

  // Demo reset
  resetDemoData: () => void;
}

const CART_STORAGE_KEY = 'tadka_table_carts_v1';

const TadkaStoreContext = createContext<TadkaStoreContextValue | null>(null);

function loadCarts(): Record<string, CartItem[]> {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CartItem[]>) : {};
  } catch {
    return {};
  }
}

export const TadkaStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<TadkaDatabase>(() => tadkaRepository.load(createSeedDatabase));
  const [cartsByTable, setCartsByTable] = useState<Record<string, CartItem[]>>(() => loadCarts());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist DB on change
  useEffect(() => {
    tadkaRepository.save(db);
  }, [db]);

  // Persist carts on change
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartsByTable));
    } catch {
      // ignore
    }
  }, [cartsByTable]);

  // Cross-tab real-time sync via storage events (useful when presenting Customer, Kitchen, Owner in separate tabs!)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TADKA_STORAGE_KEY && e.newValue) {
        try {
          setDb(JSON.parse(e.newValue) as TadkaDatabase);
        } catch {
          // ignore
        }
      }
      if (e.key === CART_STORAGE_KEY && e.newValue) {
        try {
          setCartsByTable(JSON.parse(e.newValue) as Record<string, CartItem[]>);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const getCartForTable = useCallback(
    (tableToken: string) => cartsByTable[tableToken] ?? [],
    [cartsByTable],
  );

  const addToCart = useCallback(
    (
      tableToken: string,
      item: MenuItem,
      quantity: number,
      selectedCustomizations: SelectedCustomization[],
      specialInstructions: string,
    ) => {
      const custSignature = selectedCustomizations
        .map((c) => c.id)
        .sort()
        .join(',');
      const noteSignature = specialInstructions.trim().toLowerCase();

      setCartsByTable((prev) => {
        const current = prev[tableToken] ?? [];
        const existingIdx = current.findIndex(
          (line) =>
            line.menuItemId === item.id &&
            line.selectedCustomizations
              .map((c) => c.id)
              .sort()
              .join(',') === custSignature &&
            line.specialInstructions.trim().toLowerCase() === noteSignature,
        );

        if (existingIdx >= 0) {
          const updated = [...current];
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: updated[existingIdx].quantity + quantity,
          };
          return { ...prev, [tableToken]: updated };
        }

        const newLine: CartItem = {
          cartLineId: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          menuItemId: item.id,
          name: item.name,
          image: item.image,
          basePrice: item.price,
          quantity,
          selectedCustomizations,
          specialInstructions: specialInstructions.trim(),
        };
        return { ...prev, [tableToken]: [...current, newLine] };
      });

      pushToast({
        title: `Added ${item.name}`,
        description: `${quantity} × added to your table order`,
        variant: 'success',
      });
    },
    [pushToast],
  );

  const updateCartQuantity = useCallback((tableToken: string, cartLineId: string, delta: number) => {
    setCartsByTable((prev) => {
      const current = prev[tableToken] ?? [];
      const updated = current
        .map((line) =>
          line.cartLineId === cartLineId ? { ...line, quantity: line.quantity + delta } : line,
        )
        .filter((line) => line.quantity > 0);
      return { ...prev, [tableToken]: updated };
    });
  }, []);

  const removeCartItem = useCallback((tableToken: string, cartLineId: string) => {
    setCartsByTable((prev) => {
      const current = prev[tableToken] ?? [];
      return {
        ...prev,
        [tableToken]: current.filter((line) => line.cartLineId !== cartLineId),
      };
    });
  }, []);

  const clearCart = useCallback((tableToken: string) => {
    setCartsByTable((prev) => ({ ...prev, [tableToken]: [] }));
  }, []);

  const placeOrder = useCallback(
    ({
      tableToken,
      customerName,
      orderType,
      paymentMethod,
      notes,
    }: {
      tableToken: string;
      customerName: string;
      orderType: OrderType;
      paymentMethod: PaymentMethod;
      notes?: string;
    }): Order | null => {
      const cart = cartsByTable[tableToken] ?? [];
      if (cart.length === 0) return null;

      const table = db.tables.find((t) => t.token === tableToken && t.isActive);
      if (!table) {
        pushToast({
          title: 'Invalid or inactive table QR',
          description: 'Please rescan a valid active table QR code.',
          variant: 'error',
        });
        return null;
      }

      const orderItems = cart.map((line) => {
        const custSum = line.selectedCustomizations.reduce((s, c) => s + c.priceDelta, 0);
        return {
          menuItemId: line.menuItemId,
          name: line.name,
          quantity: line.quantity,
          unitPrice: line.basePrice + custSum,
          selectedCustomizations: line.selectedCustomizations,
          specialInstructions: line.specialInstructions || undefined,
        };
      });

      const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const taxAmount = Math.round((subtotal * db.settings.taxRatePercent) / 100);
      const total = subtotal + taxAmount;

      const nextNum =
        db.orders.reduce((max, o) => {
          const parsed = Number(o.orderNumber.replace(/\D/g, ''));
          return Number.isFinite(parsed) && parsed > max ? parsed : max;
        }, 1046) + 1;

      const now = new Date().toISOString();
      const newOrder: Order = {
        id: `ord-${nextNum}-${Date.now()}`,
        restaurantId: db.settings.restaurantId,
        orderNumber: `CD-${nextNum}`,
        tableId: table.id,
        tableNumber: table.number,
        tableToken: table.token,
        customerName: customerName.trim() || `Table ${String(table.number).padStart(2, '0')} Guest`,
        orderType,
        status: 'received',
        priority: 'normal',
        items: orderItems,
        subtotal,
        taxAmount,
        discountAmount: 0,
        total,
        paymentMethod,
        paymentStatus: paymentMethod === 'Cash' ? 'Pending' : 'Paid',
        createdAt: now,
        updatedAt: now,
        estimatedMinutes: 15,
        kitchenNote: notes?.trim() || undefined,
      };

      setDb((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        tables: prev.tables.map((t) =>
          t.id === table.id ? { ...t, status: 'occupied' } : t,
        ),
      }));

      clearCart(tableToken);
      pushToast({
        title: `Order ${newOrder.orderNumber} Placed!`,
        description: `Table ${String(table.number).padStart(2, '0')} order sent to the ${db.settings.name} kitchen.`,
        variant: 'success',
      });
      return newOrder;
    },
    [cartsByTable, clearCart, db.orders, db.settings.name, db.settings.restaurantId, db.settings.taxRatePercent, db.tables, pushToast],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status, updatedAt: now } : o,
        ),
      }));
      const labelMap: Record<OrderStatus, string> = {
        received: 'Moved to New Orders',
        queued: 'Order Accepted — Ready for Preparation',
        cooking: 'Cooking Started',
        ready: 'Now Cooked & Ready to Serve',
        served: 'Order Served & Completed',
      };
      pushToast({
        title: labelMap[status],
        description: 'Order status updated across Customer, Kitchen & Owner views.',
        variant: 'info',
      });
    },
    [pushToast],
  );

  const toggleOrderItemPrepared = useCallback((orderId: string, itemIndex: number) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const updatedItems = o.items.map((item, idx) =>
          idx === itemIndex ? { ...item, isPrepared: !item.isPrepared } : item,
        );
        return { ...o, items: updatedItems, updatedAt: now };
      }),
    }));
  }, []);

  const updateOrderEstimatedMinutes = useCallback(
    (orderId: string, minutes: number) => {
      const clamped = Math.max(5, Math.min(90, minutes));
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, estimatedMinutes: clamped } : o,
        ),
      }));
      pushToast({
        title: `Prep ETA updated to ${clamped} mins`,
        variant: 'info',
      });
    },
    [pushToast],
  );

  const toggleOrderPriority = useCallback((orderId: string) => {
    setDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? { ...o, priority: (o.priority === 'rush' ? 'normal' : 'rush') as OrderPriority }
          : o,
      ),
    }));
  }, []);

  const markOrderPaymentStatus = useCallback(
    (orderId: string, paymentStatus: PaymentStatus) => {
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, paymentStatus } : o)),
      }));
      pushToast({
        title: `Payment marked ${paymentStatus}`,
        variant: 'success',
      });
    },
    [pushToast],
  );

  const simulateIncomingOrder = useCallback((): Order => {
    const availableItems = db.menuItems.filter((m) => m.available);
    const pick1 = availableItems[Math.floor(Math.random() * availableItems.length)] ?? db.menuItems[0];
    const pick2 =
      availableItems[Math.floor(Math.random() * availableItems.length)] ??
      db.menuItems[db.menuItems.length - 1];
    const randomTable = db.tables[Math.floor(Math.random() * db.tables.length)] ?? db.tables[0];

    const nextNum =
      db.orders.reduce((max, o) => {
        const parsed = Number(o.orderNumber.replace(/\D/g, ''));
        return Number.isFinite(parsed) && parsed > max ? parsed : max;
      }, 1046) + 1;

    const items = [
      {
        menuItemId: pick1.id,
        name: pick1.name,
        quantity: 1,
        unitPrice: pick1.price,
        selectedCustomizations: [],
      },
      {
        menuItemId: pick2.id,
        name: pick2.name,
        quantity: 2,
        unitPrice: pick2.price,
        selectedCustomizations: [],
        specialInstructions: 'Table walk-in rush',
      },
    ];
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const taxAmount = Math.round((subtotal * db.settings.taxRatePercent) / 100);
    const total = subtotal + taxAmount;
    const now = new Date().toISOString();

    const simulated: Order = {
      id: `ord-${nextNum}-${Date.now()}`,
      restaurantId: db.settings.restaurantId,
      orderNumber: `CD-${nextNum}`,
      tableId: randomTable.id,
      tableNumber: randomTable.number,
      tableToken: randomTable.token,
      customerName: 'Walk-in Guest',
      orderType: 'Dine-In',
      status: 'received',
      priority: Math.random() > 0.5 ? 'rush' : 'normal',
      items,
      subtotal,
      taxAmount,
      discountAmount: 0,
      total,
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      createdAt: now,
      updatedAt: now,
      estimatedMinutes: 14,
    };

    setDb((prev) => ({
      ...prev,
      orders: [simulated, ...prev.orders],
      tables: prev.tables.map((t) =>
        t.token === randomTable.token ? { ...t, status: 'occupied' } : t,
      ),
    }));

    pushToast({
      title: `New Order ${simulated.orderNumber} — Table ${simulated.tableNumber}`,
      description: `${pick1.name} & ${pick2.name}`,
      variant: 'warning',
    });

    return simulated;
  }, [db.menuItems, db.orders, db.settings.restaurantId, db.settings.taxRatePercent, db.tables, pushToast]);

  const requestWaiter = useCallback(
    (tableToken: string, reason: string) => {
      const table = db.tables.find((t) => t.token === tableToken);
      if (!table) return;
      const tableNumber = table.number;
      const call: WaiterCall = {
        id: `wc-${Date.now()}`,
        tableNumber,
        tableToken,
        reason,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        waiterCalls: [call, ...prev.waiterCalls],
      }));
      pushToast({
        title: `Server notified for Table ${tableNumber}`,
        description: reason,
        variant: 'info',
      });
    },
    [db.tables, pushToast],
  );

  const resolveWaiterCall = useCallback(
    (callId: string) => {
      setDb((prev) => ({
        ...prev,
        waiterCalls: prev.waiterCalls.map((c) =>
          c.id === callId ? { ...c, status: 'resolved' } : c,
        ),
      }));
      pushToast({ title: 'Table assistance marked resolved', variant: 'success' });
    },
    [pushToast],
  );

  const addMenuItem = useCallback(
    (item: Omit<MenuItem, 'id'>) => {
      const newItem: MenuItem = {
        ...item,
        id: `item-${Date.now()}`,
      };
      setDb((prev) => ({
        ...prev,
        menuItems: [newItem, ...prev.menuItems],
      }));
      pushToast({
        title: `Added "${newItem.name}" to menu`,
        description: 'Live immediately on Customer QR menus.',
        variant: 'success',
      });
    },
    [pushToast],
  );

  const updateMenuItem = useCallback(
    (id: string, patch: Partial<MenuItem>) => {
      setDb((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
      pushToast({ title: 'Menu item updated', variant: 'success' });
    },
    [pushToast],
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((m) => m.id !== id),
      }));
      pushToast({ title: 'Menu item removed', variant: 'info' });
    },
    [pushToast],
  );

  const toggleMenuItemAvailability = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) =>
          m.id === id ? { ...m, available: !m.available } : m,
        ),
      }));
      pushToast({ title: 'Item availability updated', variant: 'info' });
    },
    [pushToast],
  );

  const addTable = useCallback(
    (table: Omit<TableInfo, 'id' | 'token' | 'restaurantId' | 'qrGeneratedAt'>) => {
      const token = generateSecureTableToken(db.settings.restaurantId, table.number);
      const newTable: TableInfo = {
        ...table,
        id: `tbl-${Date.now()}`,
        restaurantId: db.settings.restaurantId,
        token,
        qrGeneratedAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        tables: [...prev.tables, newTable].sort((a, b) => a.number - b.number),
      }));
      pushToast({
        title: `Added ${newTable.label}`,
        description: `Unique QR token (${token}) ready to download or print.`,
        variant: 'success',
      });
    },
    [db.settings.restaurantId, pushToast],
  );

  const updateTable = useCallback(
    (id: string, patch: Partial<TableInfo>) => {
      setDb((prev) => ({
        ...prev,
        tables: prev.tables
          .map((t) => (t.id === id ? { ...t, ...patch } : t))
          .sort((a, b) => a.number - b.number),
      }));
      pushToast({ title: 'Table details updated', variant: 'success' });
    },
    [pushToast],
  );

  const deleteTable = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        tables: prev.tables.filter((t) => t.id !== id),
      }));
      pushToast({ title: 'Table removed', variant: 'info' });
    },
    [pushToast],
  );

  const regenerateTableQr = useCallback(
    (id: string): TableInfo | null => {
      let updatedTable: TableInfo | null = null;
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        tables: prev.tables.map((t) => {
          if (t.id !== id) return t;
          const nextToken = generateSecureTableToken(prev.settings.restaurantId, t.number);
          updatedTable = { ...t, token: nextToken, qrGeneratedAt: now };
          return updatedTable;
        }),
      }));
      pushToast({
        title: 'QR Code Regenerated',
        description: 'Previous QR code is now invalid. Print or download the new QR.',
        variant: 'warning',
      });
      return updatedTable;
    },
    [pushToast],
  );

  const regenerateAllTableQrs = useCallback(() => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => ({
        ...t,
        token: generateSecureTableToken(prev.settings.restaurantId, t.number),
        qrGeneratedAt: now,
      })),
    }));
    pushToast({
      title: 'All Table QR Codes Regenerated',
      description: 'Every table now has a fresh unique QR token.',
      variant: 'warning',
    });
  }, [pushToast]);

  const toggleTableActive = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === id ? { ...t, isActive: !t.isActive } : t,
        ),
      }));
      pushToast({
        title: 'Table QR status updated',
        variant: 'info',
      });
    },
    [pushToast],
  );

  const updateSettings = useCallback(
    (patch: Partial<RestaurantSettings>) => {
      setDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      pushToast({ title: 'Restaurant settings saved', variant: 'success' });
    },
    [pushToast],
  );

  const loginOwner = useCallback(
    (id: string, password: string): boolean => {
      if (id.trim() === 'owner' && password === 'owner123') {
        setDb((prev) => ({
          ...prev,
          auth: { ...prev.auth, ownerAuthenticated: true },
        }));
        pushToast({ title: 'Welcome back, Owner', description: 'Signed in to Cafe Delight HQ', variant: 'success' });
        return true;
      }
      return false;
    },
    [pushToast],
  );

  const logoutOwner = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      auth: { ...prev.auth, ownerAuthenticated: false },
    }));
  }, []);

  const loginKitchen = useCallback(
    (id: string, password: string): boolean => {
      if (id.trim() === 'kitchen' && password === 'kitchen123') {
        setDb((prev) => ({
          ...prev,
          auth: { ...prev.auth, kitchenAuthenticated: true },
        }));
        pushToast({ title: 'Kitchen Display Active', description: 'KDS Station #1 connected', variant: 'success' });
        return true;
      }
      return false;
    },
    [pushToast],
  );

  const logoutKitchen = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      auth: { ...prev.auth, kitchenAuthenticated: false },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = tadkaRepository.reset(createSeedDatabase);
    setDb(fresh);
    setCartsByTable({});
    window.localStorage.removeItem(CART_STORAGE_KEY);
    pushToast({
      title: 'Demo Environment Reset',
      description: 'Restored fresh Cafe Delight menu, tables, and sample orders.',
      variant: 'info',
    });
  }, [pushToast]);

  const value = useMemo<TadkaStoreContextValue>(
    () => ({
      db,
      cartsByTable,
      toasts,
      pushToast,
      dismissToast,
      getCartForTable,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      clearCart,
      placeOrder,
      updateOrderStatus,
      toggleOrderItemPrepared,
      updateOrderEstimatedMinutes,
      toggleOrderPriority,
      markOrderPaymentStatus,
      simulateIncomingOrder,
      requestWaiter,
      resolveWaiterCall,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      toggleMenuItemAvailability,
      addTable,
      updateTable,
      deleteTable,
      regenerateTableQr,
      regenerateAllTableQrs,
      toggleTableActive,
      updateSettings,
      loginOwner,
      logoutOwner,
      loginKitchen,
      logoutKitchen,
      resetDemoData,
    }),
    [
      db,
      cartsByTable,
      toasts,
      pushToast,
      dismissToast,
      getCartForTable,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      clearCart,
      placeOrder,
      updateOrderStatus,
      toggleOrderItemPrepared,
      updateOrderEstimatedMinutes,
      toggleOrderPriority,
      markOrderPaymentStatus,
      simulateIncomingOrder,
      requestWaiter,
      resolveWaiterCall,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      toggleMenuItemAvailability,
      addTable,
      updateTable,
      deleteTable,
      regenerateTableQr,
      regenerateAllTableQrs,
      toggleTableActive,
      updateSettings,
      loginOwner,
      logoutOwner,
      loginKitchen,
      logoutKitchen,
      resetDemoData,
    ],
  );

  return <TadkaStoreContext.Provider value={value}>{children}</TadkaStoreContext.Provider>;
};

export function useTadkaStore(): TadkaStoreContextValue {
  const ctx = useContext(TadkaStoreContext);
  if (!ctx) throw new Error('useTadkaStore must be used inside TadkaStoreProvider');
  return ctx;
}

