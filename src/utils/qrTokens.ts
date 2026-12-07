import type { TableInfo } from '../types/domain';

/**
 * Generates a unique, unpredictable URL-safe token for a table QR code.
 * Example: cd-t03-k8m2x9q4
 */
export function generateSecureTableToken(restaurantId: string, tableNumber: number): string {
  const prefix = restaurantId
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]?.toLowerCase() ?? '')
    .join('')
    .slice(0, 3) || 'tt';

  const paddedNum = String(tableNumber).padStart(2, '0');
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(8);

  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let randomPart = '';
  for (let i = 0; i < bytes.length; i += 1) {
    randomPart += alphabet[bytes[i] % alphabet.length];
  }

  return `${prefix}-t${paddedNum}-${randomPart}`;
}

/**
 * Resolves the active application origin dynamically (never hardcodes localhost).
 */
export function getDynamicBaseUrl(customOverride?: string): string {
  const trimmed = customOverride?.trim().replace(/\/+$/, '');
  if (trimmed) {
    return trimmed;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function isLocalhostOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

/**
 * Builds the scannable QR URL identifying restaurantId, tableId, and unique tableToken.
 */
export function buildTableQrUrl(
  table: Pick<TableInfo, 'id' | 'token'>,
  restaurantId: string,
  customBaseUrl?: string,
): string {
  const base = getDynamicBaseUrl(customBaseUrl);
  const params = new URLSearchParams({
    r: restaurantId,
    t: table.id,
  });
  return `${base}/menu/${encodeURIComponent(table.token)}?${params.toString()}`;
}

/**
 * Renders a branded printable/downloadable PNG card from an existing QR canvas element.
 */
export function exportBrandedQrPng(
  qrCanvas: HTMLCanvasElement,
  options: {
    restaurantName: string;
    tableLabel: string;
    zone: string;
    token: string;
    filename: string;
  },
): void {
  const width = 720;
  const height = 920;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) return;

  // Warm cream card background
  ctx.fillStyle = '#fdfaf5';
  ctx.fillRect(0, 0, width, height);

  // Outer deep forest green border
  ctx.strokeStyle = '#113226';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Top header band
  ctx.fillStyle = '#113226';
  ctx.fillRect(24, 24, width - 48, 150);

  // Restaurant Name
  ctx.fillStyle = '#fdfaf5';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(options.restaurantName, width / 2, 95);

  ctx.fillStyle = '#f5b041';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('SCAN TO VIEW MENU & ORDER', width / 2, 138);

  // Table Label
  ctx.fillStyle = '#160e0a';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText(options.tableLabel, width / 2, 250);

  ctx.fillStyle = '#1f5a44';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(options.zone.toUpperCase(), width / 2, 286);

  // QR Container
  const qrSize = 420;
  const qrX = (width - qrSize) / 2;
  const qrY = 325;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
  ctx.strokeStyle = '#e59a2d';
  ctx.lineWidth = 4;
  ctx.strokeRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);

  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  // Footer
  ctx.fillStyle = '#57534e';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('No app download required • Instant kitchen ordering', width / 2, 822);

  ctx.fillStyle = '#a8a29e';
  ctx.font = '500 14px monospace';
  ctx.fillText(`Token: ${options.token} • Powered by Tadka Table`, width / 2, 858);

  const link = document.createElement('a');
  link.href = out.toDataURL('image/png');
  link.download = options.filename;
  link.click();
}

