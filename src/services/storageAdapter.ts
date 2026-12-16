import type { Order, TableInfo, TadkaDatabase, WaiterCall } from '../types/domain';
import { generateSecureTableToken } from '../utils/qrTokens';

/**
 * Data Persistence Interface
 * Designed so LocalStorageRepository can be swapped cleanly for a SupabaseRepository
 * without changing UI components or business logic.
 */
export interface TadkaDataRepository {
  load(seedFactory: () => TadkaDatabase): TadkaDatabase;
  save(data: TadkaDatabase): void;
}

const STORAGE_KEY = 'tadka_table_cafe_delight_v1';

function migrateTablesAndLinks(
  parsed: Partial<TadkaDatabase>,
  fallback: TadkaDatabase,
): {
  settings: TadkaDatabase['settings'];
  tables: TableInfo[];
  orders: Order[];
  waiterCalls: WaiterCall[];
} {
  const settings: TadkaDatabase['settings'] = {
    ...fallback.settings,
    ...(parsed.settings ?? {}),
    restaurantId: parsed.settings?.restaurantId || fallback.settings.restaurantId,
  };

  const rawTables =
    Array.isArray(parsed.tables)
      ? parsed.tables
      : fallback.tables;

  const oldTokenToNew = new Map<string, { token: string; id: string }>();
  const now = new Date().toISOString();

  const tables: TableInfo[] = rawTables.map((t) => {
    const isLegacyPredictable = /^table-\d+$/.test(t.token);
    const token = isLegacyPredictable
      ? generateSecureTableToken(settings.restaurantId, t.number)
      : t.token;
    if (token !== t.token) {
      oldTokenToNew.set(t.token, { token, id: t.id });
    }
    return {
      ...t,
      restaurantId: t.restaurantId || settings.restaurantId,
      token,
      isActive: typeof t.isActive === 'boolean' ? t.isActive : true,
      qrGeneratedAt: t.qrGeneratedAt || now,
    };
  });

  const findTableByNumber = (num: number) => tables.find((t) => t.number === num);

  const orders: Order[] = (Array.isArray(parsed.orders) ? parsed.orders : fallback.orders).map(
    (o) => {
      const remapped = oldTokenToNew.get(o.tableToken);
      const matchedTable = remapped
        ? { token: remapped.token, id: remapped.id }
        : findTableByNumber(o.tableNumber);
      return {
        ...o,
        restaurantId: o.restaurantId || settings.restaurantId,
        tableId: o.tableId || matchedTable?.id || `tbl-${o.tableNumber}`,
        tableToken: remapped?.token || o.tableToken,
      };
    },
  );

  const waiterCalls: WaiterCall[] = (
    Array.isArray(parsed.waiterCalls) ? parsed.waiterCalls : fallback.waiterCalls
  ).map((wc) => ({
    ...wc,
    tableToken: oldTokenToNew.get(wc.tableToken)?.token || wc.tableToken,
  }));

  return { settings, tables, orders, waiterCalls };
}

export class LocalStorageRepository implements TadkaDataRepository {
  load(seedFactory: () => TadkaDatabase): TadkaDatabase {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = seedFactory();
        this.save(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as Partial<TadkaDatabase>;
      const fallback = seedFactory();
      const migrated = migrateTablesAndLinks(parsed, fallback);

      const db: TadkaDatabase = {
        settings: migrated.settings,
        menuItems:
          Array.isArray(parsed.menuItems) && parsed.menuItems.length > 0
            ? parsed.menuItems
            : fallback.menuItems,
        tables: migrated.tables,
        orders: migrated.orders,
        waiterCalls: migrated.waiterCalls,
        customers: Array.isArray(parsed.customers) ? parsed.customers : fallback.customers,
        auth: parsed.auth ?? fallback.auth,
      };
      if (!(parsed as { cleaned?: boolean }).cleaned) {
        const oldContact = {
      address: '42 Courtyard Lane, Indiranagar, Bengaluru 560038',
      phone: '+91 80 4128 9200',
      email: 'hello@cafedelight.in',
      openingHours: '08:30 AM – 11:30 PM (Mon–Sun)',
      gstNumber: '29AABCC4821K1Z5',
      wifiPassword: 'Delight@Roast26',
        };
        for (const key of Object.keys(oldContact) as (keyof typeof oldContact)[]) {
          if (db.settings[key] === oldContact[key]) db.settings[key] = '';
        }
        db.menuItems = db.menuItems.filter(item => !/^item-([1-9]|1\d|2[0-4])$/.test(item.id));
        db.customers = db.customers.filter(c => !/^cust-[1-6]$/.test(c.id));
        db.waiterCalls = db.waiterCalls.filter(c => c.id !== 'wc-1');
        db.orders = db.orders.filter(o => !/^ord-104[0-6]$/.test(o.id) &&
          !(o.customerName === 'Walk-in Guest' && o.items[1]?.specialInstructions === 'Table walk-in rush'));
        for (const t of db.tables) {
          if (db.orders.some(o => o.tableId === t.id && o.status !== 'served')) continue;
          if (t.status === 'occupied' || (t.id === 'tbl-6' && t.status === 'reserved')) t.status = 'available';
        }
      }
      this.save(db);
      return db;
    } catch {
      const initial = seedFactory();
      this.save(initial);
      return initial;
    }
  }

  save(data: TadkaDatabase): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, cleaned: true }));
    } catch {
      // Ignore storage quota errors
    }
  }

}

export const tadkaRepository: TadkaDataRepository = new LocalStorageRepository();
export const TADKA_STORAGE_KEY = STORAGE_KEY;
