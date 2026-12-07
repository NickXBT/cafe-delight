export type MenuCategory =
  | 'Burgers'
  | 'Pizza'
  | 'Starters'
  | 'Main Course'
  | 'Sandwiches'
  | 'Desserts'
  | 'Beverages';

export const MENU_CATEGORIES: MenuCategory[] = [
  'Burgers',
  'Pizza',
  'Starters',
  'Main Course',
  'Sandwiches',
  'Desserts',
  'Beverages',
];

export type OrderStatus = 'received' | 'queued' | 'cooking' | 'ready' | 'served';
export type OrderType = 'Dine-In' | 'Takeaway';
export type OrderPriority = 'normal' | 'rush';
export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Apple Pay';
export type PaymentStatus = 'Paid' | 'Pending';

export interface CustomizationChoice {
  id: string;
  label: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  image: string;
  isBestseller?: boolean;
  isRecommended?: boolean;
  isSpecialOffer?: boolean;
  offerLabel?: string;
  isVeg: boolean;
  prepTimeMinutes: number;
  available: boolean;
  calories?: number;
  customizations: CustomizationChoice[];
}

export interface TableInfo {
  id: string;
  restaurantId: string;
  number: number;
  token: string;
  label: string;
  capacity: number;
  zone: 'Main Dining' | 'Window Booth' | 'Garden Patio' | 'Chef Counter';
  status: 'available' | 'occupied' | 'reserved';
  isActive: boolean;
  qrGeneratedAt: string;
}

export interface SelectedCustomization {
  id: string;
  label: string;
  priceDelta: number;
}

export interface CartItem {
  cartLineId: string;
  menuItemId: string;
  name: string;
  image: string;
  basePrice: number;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
  specialInstructions: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  selectedCustomizations: SelectedCustomization[];
  specialInstructions?: string;
  isPrepared?: boolean;
}

export interface Order {
  id: string;
  restaurantId: string;
  orderNumber: string;
  tableId: string;
  tableNumber: number;
  tableToken: string;
  customerName: string;
  orderType: OrderType;
  status: OrderStatus;
  priority: OrderPriority;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  estimatedMinutes: number;
  kitchenNote?: string;
}

export interface WaiterCall {
  id: string;
  tableNumber: number;
  tableToken: string;
  reason: string;
  status: 'pending' | 'resolved';
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  visits: number;
  totalSpent: number;
  favoriteItem: string;
  lastVisit: string;
}

export interface RestaurantSettings {
  restaurantId: string;
  name: string;
  brandSubtitle: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  taxRatePercent: number;
  currencySymbol: string;
  gstNumber: string;
  wifiPassword: string;
  qrBaseUrl?: string;
}

export interface DailyRevenuePoint {
  day: string;
  revenue: number;
  orders: number;
}

export interface WeeklyRevenuePoint {
  week: string;
  revenue: number;
  orders: number;
}

export interface MonthlyRevenuePoint {
  month: string;
  revenue: number;
  orders: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export interface AuthState {
  ownerAuthenticated: boolean;
  kitchenAuthenticated: boolean;
}

export interface TadkaDatabase {
  settings: RestaurantSettings;
  menuItems: MenuItem[];
  tables: TableInfo[];
  orders: Order[];
  waiterCalls: WaiterCall[];
  customers: CustomerRecord[];
  auth: AuthState;
}

