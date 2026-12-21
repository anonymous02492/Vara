import type { StoreCategory } from '../types';

export const VARA_IMAGES = {
  hero: '/src/assets/images/hero_campus_essentials_1797877582014.jpg',
  gadgetsBanner: '/src/assets/images/store_gadgets_banner_1797877583090.jpg',
  cosmeticsBanner: '/src/assets/images/store_cosmetics_banner_1797877583578.jpg',
  servicesBanner: '/src/assets/images/store_services_banner_1797877583585.jpg',
  techAudio: '/src/assets/images/product_tech_audio_1797877582805.jpg',
  skincareKit: '/src/assets/images/product_skincare_kit_1797877584329.jpg',
} as const;

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₦${new Intl.NumberFormat('en-NG', {
    maximumFractionDigits: 0,
  }).format(Math.round(safe))}`;
}

export function formatOrderDate(value: unknown): string {
  if (!value) return 'Just now';
  try {
    let date: Date;
    if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      date = (value as { toDate: () => Date }).toDate();
    } else if (typeof value === 'object' && value !== null && 'seconds' in value && typeof (value as { seconds: number }).seconds === 'number') {
      date = new Date((value as { seconds: number }).seconds * 1000);
    } else if (value instanceof Date) {
      date = value;
    } else {
      date = new Date(String(value));
    }
    if (Number.isNaN(date.getTime())) return 'Recent';
    return new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'Recent';
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
}

export function getCategoryImage(category: StoreCategory): string {
  switch (category) {
    case 'Gadgets':
      return VARA_IMAGES.techAudio;
    case 'Cosmetics':
      return VARA_IMAGES.skincareKit;
    case 'Services':
      return VARA_IMAGES.servicesBanner;
    default:
      return VARA_IMAGES.hero;
  }
}

export function getCategoryBanner(category: StoreCategory): string {
  switch (category) {
    case 'Gadgets':
      return VARA_IMAGES.gadgetsBanner;
    case 'Cosmetics':
      return VARA_IMAGES.cosmeticsBanner;
    case 'Services':
      return VARA_IMAGES.servicesBanner;
    default:
      return VARA_IMAGES.hero;
  }
}

export function isValidFirestoreId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

export function generateId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}-${ts}-${rand}`;
}
