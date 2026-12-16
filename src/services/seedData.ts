import type { TableInfo, TadkaDatabase } from '../types/domain';

export function createSeedDatabase(): TadkaDatabase {
  const restaurantId = 'cafe-delight';
  const now = new Date().toISOString();

  const tables: TableInfo[] = [
    {
      id: 'tbl-1',
      restaurantId,
      number: 1,
      token: 'cd-t01-9k4m2x7p',
      label: 'Table 01',
      capacity: 2,
      zone: 'Window Booth',
      status: 'available',
      isActive: true,
      qrGeneratedAt: now,
    },
    {
      id: 'tbl-2',
      restaurantId,
      number: 2,
      token: 'cd-t02-5n8q3v6r',
      label: 'Table 02',
      capacity: 4,
      zone: 'Main Dining',
      status: 'available',
      isActive: true,
      qrGeneratedAt: now,
    },
    {
      id: 'tbl-3',
      restaurantId,
      number: 3,
      token: 'cd-t03-2w7j9c4t',
      label: 'Table 03',
      capacity: 4,
      zone: 'Main Dining',
      status: 'available',
      isActive: true,
      qrGeneratedAt: now,
    },
    {
      id: 'tbl-4',
      restaurantId,
      number: 4,
      token: 'cd-t04-8p3f6h1z',
      label: 'Table 04',
      capacity: 6,
      zone: 'Garden Patio',
      status: 'available',
      isActive: true,
      qrGeneratedAt: now,
    },
    {
      id: 'tbl-5',
      restaurantId,
      number: 5,
      token: 'cd-t05-4m9x2k5b',
      label: 'Table 05',
      capacity: 2,
      zone: 'Chef Counter',
      status: 'available',
      isActive: true,
      qrGeneratedAt: now,
    },
    {
      id: 'tbl-6',
      restaurantId,
      number: 6,
      token: 'cd-t06-6r2v8n3d',
      label: 'Table 06',
      capacity: 4,
      zone: 'Garden Patio',
      status: 'available',
      isActive: true,
      qrGeneratedAt: now,
    },
  ];

  return {
    settings: {
      restaurantId,
      name: 'Cafe Delight',
      brandSubtitle: 'Artisan Kitchen & Specialty Roastery',
      tagline: 'Freshly prepared. Beautifully served.',
      address: '',
      phone: '',
      email: '',
      openingHours: '',
      taxRatePercent: 5,
      currencySymbol: '₹',
      gstNumber: '',
      wifiPassword: '',
    },
    tables,
    menuItems: [], orders: [], waiterCalls: [], customers: [],
    auth: {
      ownerAuthenticated: false,
      kitchenAuthenticated: false,
    },
  };
}
