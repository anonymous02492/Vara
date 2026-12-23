export type RegionStatus = 'active' | 'upcoming' | 'unreached';

export type PinCategory = 'store' | 'service' | 'seller';

export type RegionTier = 'nigeria' | 'lagos-inset';

export interface VaraCoordinates {
  x: number;
  y: number;
}

export interface VaraRegion {
  id: string;
  name: string;
  shortName: string;
  order: number;
  status: RegionStatus;
  partnerCount: number;
  svgPathId: string;
  d: string;
  labelPosition: VaraCoordinates;
  tier: RegionTier;
  corridorSummary: string;
}

export interface VaraPin {
  id: string;
  name: string;
  category: PinCategory;
  regionId: string;
  areaLabel: string;
  verified: boolean;
  coordinates: VaraCoordinates;
  shortNote: string;
  searchHint?: string;
}

export interface VaraViewState {
  version: number;
  regions: VaraRegion[];
  pins: VaraPin[];
  expansionOrder: string[];
}

export type VaraViewFallbackReason = 'empty' | 'corrupted' | 'invalid' | null;

export interface VaraViewLoadResult {
  state: VaraViewState;
  usedFallback: boolean;
  fallbackReason: VaraViewFallbackReason;
  skippedPinsCount: number;
}
