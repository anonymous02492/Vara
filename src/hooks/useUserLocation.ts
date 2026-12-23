import { useCallback, useEffect, useRef, useState } from 'react';

export const LOCATION_CACHE_KEY = 'vara_user_location_v1';
export const LOCATION_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const GEOLOCATION_TIMEOUT_MS = 8000;
const FETCH_TIMEOUT_MS = 8000;

export type LocationKind = 'campus' | 'area' | 'manual';
export type LocationStatus = 'idle' | 'loading' | 'resolved' | 'denied' | 'error';

export interface UserLocationData {
  label: string;
  kind: LocationKind;
  fullAddress?: string;
  lat?: number;
  lon?: number;
  updatedAt: number;
  source: 'auto' | 'manual';
}

interface NominatimAddress {
  university?: string;
  college?: string;
  school?: string;
  campus?: string;
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state_district?: string;
  state?: string;
}

interface NominatimReverseResponse {
  name?: string;
  display_name?: string;
  category?: string;
  class?: string;
  type?: string;
  address?: NominatimAddress;
  extratags?: {
    amenity?: string;
    [key: string]: string | undefined;
  };
}

const CAMPUS_TAGS = new Set(['university', 'college', 'school', 'campus']);
const CAMPUS_NAME_PATTERN =
  /\b(university|polytechnic|college of|school of|campus|institute of technology|uni\b|babcock|covenant)\b/i;

function readCachedLocation(): UserLocationData | null {
  try {
    const raw = localStorage.getItem(LOCATION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserLocationData>;
    if (!parsed || typeof parsed.label !== 'string' || !parsed.label.trim()) {
      return null;
    }
    if (typeof parsed.updatedAt !== 'number') {
      return null;
    }
    const source = parsed.source === 'manual' ? 'manual' : 'auto';
    // Honor manual user overrides indefinitely until cleared or refreshed
    if (source === 'auto' && Date.now() - parsed.updatedAt > LOCATION_CACHE_TTL_MS) {
      return null;
    }
    return {
      label: parsed.label.trim(),
      kind:
        parsed.kind === 'campus' || parsed.kind === 'manual' || parsed.kind === 'area'
          ? parsed.kind
          : source === 'manual'
          ? 'manual'
          : 'area',
      fullAddress: typeof parsed.fullAddress === 'string' ? parsed.fullAddress : undefined,
      lat: typeof parsed.lat === 'number' ? parsed.lat : undefined,
      lon: typeof parsed.lon === 'number' ? parsed.lon : undefined,
      updatedAt: parsed.updatedAt,
      source,
    };
  } catch {
    return null;
  }
}

function writeCachedLocation(data: UserLocationData | null): void {
  try {
    if (!data) {
      localStorage.removeItem(LOCATION_CACHE_KEY);
    } else {
      localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function cleanLabel(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed.length > 0 ? trimmed : null;
}

export function formatNominatimLocation(
  response: NominatimReverseResponse,
  lat: number,
  lon: number
): UserLocationData | null {
  const addr = response.address || {};
  const amenity = (response.extratags?.amenity || '').toLowerCase();
  const objType = (response.type || '').toLowerCase();
  const objClass = (response.class || response.category || '').toLowerCase();
  const rawName = cleanLabel(response.name);

  // 1. Direct campus/school address fields take top priority
  const directCampus =
    cleanLabel(addr.university) ||
    cleanLabel(addr.college) ||
    cleanLabel(addr.school) ||
    cleanLabel(addr.campus);

  if (directCampus) {
    return {
      label: directCampus,
      kind: 'campus',
      fullAddress: cleanLabel(response.display_name) || undefined,
      lat,
      lon,
      updatedAt: Date.now(),
      source: 'auto',
    };
  }

  // 2. Nominatim extratags / type indicating a school/university/campus
  const isCampusTagged =
    CAMPUS_TAGS.has(amenity) ||
    CAMPUS_TAGS.has(objType) ||
    (objClass === 'amenity' && CAMPUS_TAGS.has(objType));

  if (isCampusTagged && rawName) {
    return {
      label: rawName,
      kind: 'campus',
      fullAddress: cleanLabel(response.display_name) || undefined,
      lat,
      lon,
      updatedAt: Date.now(),
      source: 'auto',
    };
  }

  // 3. Name explicitly matches a university/college/polytechnic/campus
  if (rawName && CAMPUS_NAME_PATTERN.test(rawName)) {
    return {
      label: rawName,
      kind: 'campus',
      fullAddress: cleanLabel(response.display_name) || undefined,
      lat,
      lon,
      updatedAt: Date.now(),
      source: 'auto',
    };
  }

  // 4. Fallback to neighbourhood / suburb / city / town / state
  const area =
    cleanLabel(addr.suburb) ||
    cleanLabel(addr.city) ||
    cleanLabel(addr.town) ||
    cleanLabel(addr.neighbourhood) ||
    cleanLabel(addr.quarter) ||
    cleanLabel(addr.city_district) ||
    cleanLabel(addr.village) ||
    cleanLabel(addr.municipality) ||
    cleanLabel(addr.county) ||
    cleanLabel(addr.state);

  if (area) {
    return {
      label: area,
      kind: 'area',
      fullAddress: cleanLabel(response.display_name) || undefined,
      lat,
      lon,
      updatedAt: Date.now(),
      source: 'auto',
    };
  }

  return null;
}

function getCurrentPositionAsync(timeoutMs = GEOLOCATION_TIMEOUT_MS): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: timeoutMs,
      maximumAge: 10 * 60 * 1000,
    });
  });
}

async function reverseGeocode(lat: number, lon: number): Promise<UserLocationData | null> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&extratags=1`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as NominatimReverseResponse;
    return formatNominatimLocation(payload, lat, lon);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export interface UseUserLocationResult {
  location: UserLocationData | null;
  loading: boolean;
  status: LocationStatus;
  error: string | null;
  refreshLocation: () => Promise<UserLocationData | null>;
  setManualLocation: (label: string) => UserLocationData | null;
  clearLocation: () => void;
}

export function useUserLocation(): UseUserLocationResult {
  const [location, setLocation] = useState<UserLocationData | null>(() => readCachedLocation());
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<LocationStatus>(() =>
    readCachedLocation() ? 'resolved' : 'idle'
  );
  const [error, setError] = useState<string | null>(null);
  const isDetectingRef = useRef(false);

  const detectLocation = useCallback(async (force = false): Promise<UserLocationData | null> => {
    if (isDetectingRef.current) return null;

    if (!force) {
      const cached = readCachedLocation();
      if (cached) {
        setLocation(cached);
        setStatus('resolved');
        setError(null);
        return cached;
      }
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('error');
      setError('Location detection is unavailable in this browser.');
      return null;
    }

    isDetectingRef.current = true;
    setLoading(true);
    setStatus('loading');
    setError(null);

    try {
      const position = await getCurrentPositionAsync(GEOLOCATION_TIMEOUT_MS);
      const { latitude, longitude } = position.coords;
      const resolved = await reverseGeocode(latitude, longitude);

      if (resolved) {
        writeCachedLocation(resolved);
        setLocation(resolved);
        setStatus('resolved');
        setError(null);
        return resolved;
      }

      setStatus('error');
      setError('Could not identify your campus or area right now. Enter it manually below.');
      return null;
    } catch (err) {
      const geoErr = err as GeolocationPositionError | undefined;
      if (geoErr && typeof geoErr.code === 'number') {
        if (geoErr.code === 1) {
          setStatus('denied');
          setError('Location permission denied. You can type your campus or city below.');
        } else if (geoErr.code === 3) {
          setStatus('error');
          setError('Location request timed out. Try again or enter it manually.');
        } else {
          setStatus('error');
          setError('Location is currently unavailable. You can enter it manually below.');
        }
      } else {
        setStatus('error');
        setError('Could not detect location. You can enter it manually below.');
      }
      return null;
    } finally {
      setLoading(false);
      isDetectingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const cached = readCachedLocation();
    if (cached) {
      setLocation(cached);
      setStatus('resolved');
      return;
    }
    void detectLocation(false);
  }, [detectLocation]);

  const refreshLocation = useCallback(async () => {
    return detectLocation(true);
  }, [detectLocation]);

  const setManualLocation = useCallback((rawInput: string): UserLocationData | null => {
    const trimmed = cleanLabel(rawInput);
    if (!trimmed) return null;
    const manual: UserLocationData = {
      label: trimmed.slice(0, 80),
      kind: 'manual',
      updatedAt: Date.now(),
      source: 'manual',
    };
    writeCachedLocation(manual);
    setLocation(manual);
    setStatus('resolved');
    setError(null);
    return manual;
  }, []);

  const clearLocation = useCallback(() => {
    writeCachedLocation(null);
    setLocation(null);
    setStatus('idle');
    setError(null);
  }, []);

  return {
    location,
    loading,
    status,
    error,
    refreshLocation,
    setManualLocation,
    clearLocation,
  };
}
