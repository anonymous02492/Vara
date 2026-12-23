import { createContext, useContext, type ReactNode } from 'react';
import { useUserLocation, type UseUserLocationResult } from '../hooks/useUserLocation';

const LocationContext = createContext<UseUserLocationResult | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const value = useUserLocation();
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext(): UseUserLocationResult {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used inside a LocationProvider');
  }
  return ctx;
}
