import type { Store, VerificationStatus } from '../types';

export const INSPECTION_WINDOW_HOURS = 48;
export const INSPECTION_WINDOW_MS = INSPECTION_WINDOW_HOURS * 60 * 60 * 1000;

/**
 * Generates a cryptographically random 6-digit handoff PIN string (e.g., "482910").
 */
export function generateHandoffPin(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return String(buf[0] % 1_000_000).padStart(6, '0');
  }
  return String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
}

/**
 * Computes SHA-256 hex digest of `${orderId}:${pin}` so vendors can verify a buyer's
 * handoff PIN against Firestore without ever reading the plaintext PIN document.
 */
export async function hashHandoffPin(orderId: string, pin: string): Promise<string> {
  const input = `${orderId}:${pin.trim()}`;
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timestampToMs(val: unknown): number | null {
  if (!val) return null;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (
    typeof val === 'object' &&
    val !== null &&
    'seconds' in val &&
    typeof (val as { seconds: number }).seconds === 'number'
  ) {
    return (val as { seconds: number }).seconds * 1000;
  }
  if (val instanceof Date) return val.getTime();
  const parsed = Date.parse(String(val));
  return Number.isNaN(parsed) ? null : parsed;
}

export function isInspectionWindowExpired(inspectionEndsAt: unknown, nowMs = Date.now()): boolean {
  const endMs = timestampToMs(inspectionEndsAt);
  if (endMs === null) return false;
  return nowMs >= endMs;
}

export function formatRemainingTime(inspectionEndsAt: unknown, nowMs = Date.now()): string {
  const endMs = timestampToMs(inspectionEndsAt);
  if (endMs === null) return '48h inspection window';
  const diff = endMs - nowMs;
  if (diff <= 0) return 'Window expired — ready for release';
  const totalMinutes = Math.floor(diff / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1) return `${hours}h ${minutes}m left`;
  return `${Math.max(1, minutes)}m left`;
}

export function getEffectiveVerificationStatus(
  store: Pick<Store, 'verificationStatus' | 'isVerified'> | null | undefined
): VerificationStatus {
  if (!store) return 'unverified';
  if (
    store.verificationStatus === 'verified' ||
    store.verificationStatus === 'pending' ||
    store.verificationStatus === 'unverified'
  ) {
    return store.verificationStatus;
  }
  return store.isVerified === true ? 'verified' : 'unverified';
}

export function isStoreVerified(
  store: Pick<Store, 'verificationStatus' | 'isVerified'> | null | undefined
): boolean {
  return getEffectiveVerificationStatus(store) === 'verified';
}
