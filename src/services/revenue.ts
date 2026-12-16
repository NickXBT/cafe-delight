import type { Order } from '../types/domain';

export function revenueSeries(orders: Order[], period: 'daily' | 'weekly' | 'monthly') {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (period === 'monthly') start.setDate(1);
  if (period === 'weekly') start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const boundary = (offset: number) => {
    const d = new Date(start);
    if (period === 'monthly') d.setMonth(d.getMonth() + offset);
    else d.setDate(d.getDate() + offset * (period === 'weekly' ? 7 : 1));
    return d;
  };
  return Array.from({ length: 7 }, (_, i) => {
    const from = boundary(i - 6), to = boundary(i - 5);
    const rows = orders.filter(o => {
      const date = new Date(o.createdAt);
      return date >= from && date < to;
    });
    const label = from.toLocaleDateString('en-IN', period === 'monthly'
      ? { month: 'short' } : { day: 'numeric', month: 'short' });
    return { label, orders: rows.length, revenue: rows.reduce((sum, o) => sum + o.total, 0) };
  });
}
