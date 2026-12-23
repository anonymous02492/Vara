import type {
  PinCategory,
  RegionStatus,
  VaraPin,
  VaraRegion,
  VaraViewLoadResult,
  VaraViewState,
} from '../types/varaView';

export const VARA_VIEW_STORAGE_KEY = 'vara_view_coverage_v1';
export const VARA_VIEW_SCHEMA_VERSION = 1;

/**
 * Deterministic order in which Vara corridors light up during the sweep.
 * Anchor hub first -> adjacent Lagos corridors -> wider Nigeria rollout hubs.
 * Unlisted regions remain intentionally uncolored / unreached.
 */
export const DEFAULT_EXPANSION_ORDER: string[] = [
  'kirikiri-hub',
  'apapa-tincan',
  'amuwo-festac',
  'yaba-surulere',
  'ikeja-mainland',
  'nigeria-abuja',
  'nigeria-rivers',
];

export const DEFAULT_VARA_REGIONS: VaraRegion[] = [
  // ---- Nigeria National Corridors (Majority intentionally unreached) ----
  {
    id: 'nigeria-nw',
    name: 'North-West (Sokoto · Kebbi · Zamfara)',
    shortName: 'North-West',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-nw',
    d: 'M65,198 L82,128 L138,74 L216,86 L218,176 L162,196 L108,204 Z',
    labelPosition: { x: 148, y: 142 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Future northern expansion zone.',
  },
  {
    id: 'nigeria-kano',
    name: 'Kano · Katsina · Jigawa',
    shortName: 'Kano',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-kano',
    d: 'M216,86 L288,92 L365,86 L358,176 L286,184 L218,176 Z',
    labelPosition: { x: 290, y: 138 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Planned commercial trade corridor.',
  },
  {
    id: 'nigeria-ne',
    name: 'North-East (Borno · Yobe · Gombe)',
    shortName: 'North-East',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-ne',
    d: 'M365,86 L438,96 L502,74 L526,134 L488,196 L456,250 L372,222 L358,176 Z',
    labelPosition: { x: 436, y: 158 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Long-term regional coverage.',
  },
  {
    id: 'nigeria-kwara-niger',
    name: 'Niger · Kwara · Kaduna West',
    shortName: 'Niger / Kwara',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-kwara-niger',
    d: 'M65,198 L108,204 L162,196 L218,176 L286,184 L272,256 L216,262 L176,274 L126,282 L76,252 Z',
    labelPosition: { x: 170, y: 234 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Open to founding seller applications.',
  },
  {
    id: 'nigeria-plateau',
    name: 'Plateau · Bauchi',
    shortName: 'Plateau',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-plateau',
    d: 'M286,184 L358,176 L372,222 L348,292 L272,286 L272,256 Z',
    labelPosition: { x: 324, y: 238 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Middle-Belt expansion not scheduled.',
  },
  {
    id: 'nigeria-taraba',
    name: 'Adamawa · Taraba',
    shortName: 'Taraba',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-taraba',
    d: 'M372,222 L456,250 L414,304 L370,356 L348,292 Z',
    labelPosition: { x: 394, y: 288 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Future eastern corridor.',
  },
  {
    id: 'nigeria-oyo-ogun',
    name: 'Oyo · Ogun · Osun',
    shortName: 'Oyo / Ogun',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-oyo-ogun',
    d: 'M76,252 L126,282 L176,274 L176,348 L140,372 L104,378 L66,352 L62,298 Z',
    labelPosition: { x: 120, y: 324 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Next-stage South-West link beyond Lagos.',
  },
  {
    id: 'nigeria-abuja',
    name: 'Abuja FCT Corridor',
    shortName: 'Abuja',
    order: 6,
    status: 'upcoming',
    partnerCount: 1,
    svgPathId: 'region-nigeria-abuja',
    d: 'M216,262 L272,256 L272,286 L268,308 L224,308 Z',
    labelPosition: { x: 245, y: 268 },
    tier: 'nigeria',
    corridorSummary: 'Upcoming rollout hub. Early seller onboarding underway.',
  },
  {
    id: 'nigeria-benue-kogi',
    name: 'Kogi · Nasarawa · Benue',
    shortName: 'Benue / Kogi',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-benue-kogi',
    d: 'M176,274 L216,262 L224,308 L268,308 L272,286 L348,292 L370,356 L328,412 L276,374 L224,368 L186,348 L176,348 Z',
    labelPosition: { x: 274, y: 344 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active.',
  },
  {
    id: 'nigeria-edo-ondo',
    name: 'Edo · Ondo · Ekiti',
    shortName: 'Edo / Ondo',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-edo-ondo',
    d: 'M140,372 L176,348 L186,348 L224,368 L218,416 L178,414 L136,408 L104,396 L104,378 Z',
    labelPosition: { x: 168, y: 388 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active.',
  },
  {
    id: 'nigeria-delta',
    name: 'Delta · Bayelsa',
    shortName: 'Delta',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-delta',
    d: 'M136,408 L178,414 L218,416 L216,456 L188,484 L160,444 Z',
    labelPosition: { x: 180, y: 444 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active.',
  },
  {
    id: 'nigeria-se',
    name: 'South-East (Enugu · Anambra · Imo)',
    shortName: 'South-East',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-se',
    d: 'M224,368 L276,374 L280,432 L250,446 L218,448 L218,416 Z',
    labelPosition: { x: 248, y: 412 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active. Planned trade corridor.',
  },
  {
    id: 'nigeria-rivers',
    name: 'Port Harcourt / Rivers Corridor',
    shortName: 'Rivers',
    order: 7,
    status: 'upcoming',
    partnerCount: 0,
    svgPathId: 'region-nigeria-rivers',
    d: 'M218,448 L250,446 L252,486 L220,496 L188,484 L216,456 Z',
    labelPosition: { x: 226, y: 472 },
    tier: 'nigeria',
    corridorSummary: 'Upcoming rollout zone following Lagos & Abuja hubs.',
  },
  {
    id: 'nigeria-crossriver',
    name: 'Cross River · Akwa Ibom',
    shortName: 'Cross River',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-nigeria-crossriver',
    d: 'M276,374 L328,412 L302,466 L284,488 L252,486 L250,446 L280,432 Z',
    labelPosition: { x: 286, y: 438 },
    tier: 'nigeria',
    corridorSummary: 'Not yet active.',
  },

  // ---- Lagos Metro Detail Inset (Anchor Hub & Adjacent Corridors) ----
  {
    id: 'ikeja-mainland',
    name: 'Ikeja · Maryland Mainland',
    shortName: 'Ikeja',
    order: 5,
    status: 'upcoming',
    partnerCount: 1,
    svgPathId: 'region-ikeja-mainland',
    d: 'M616,144 L782,144 L796,216 L694,218 L608,214 Z',
    labelPosition: { x: 660, y: 184 },
    tier: 'lagos-inset',
    corridorSummary: 'Upcoming Lagos mainland expansion zone.',
  },
  {
    id: 'amuwo-festac',
    name: 'Festac · Amuwo-Odofin',
    shortName: 'Festac / Amuwo',
    order: 3,
    status: 'upcoming',
    partnerCount: 1,
    svgPathId: 'region-amuwo-festac',
    d: 'M592,214 L694,218 L698,302 L606,306 L588,266 Z',
    labelPosition: { x: 644, y: 244 },
    tier: 'lagos-inset',
    corridorSummary: 'Upcoming adjacent corridor directly north-west of Kirikiri.',
  },
  {
    id: 'yaba-surulere',
    name: 'Surulere · Yaba Tech Corridor',
    shortName: 'Yaba / Surulere',
    order: 4,
    status: 'upcoming',
    partnerCount: 1,
    svgPathId: 'region-yaba-surulere',
    d: 'M694,218 L796,216 L810,278 L792,318 L710,312 L698,302 Z',
    labelPosition: { x: 750, y: 242 },
    tier: 'lagos-inset',
    corridorSummary: 'Upcoming creator, service, and student commerce corridor.',
  },
  {
    id: 'kirikiri-hub',
    name: 'Kirikiri Anchor Hub',
    shortName: 'Kirikiri Hub',
    order: 1,
    status: 'active',
    partnerCount: 3,
    svgPathId: 'region-kirikiri-hub',
    d: 'M606,306 L698,302 L710,312 L708,390 L618,390 L600,352 Z',
    labelPosition: { x: 656, y: 318 },
    tier: 'lagos-inset',
    corridorSummary: 'Active primary hub. Fast same-day pickups and verified sellers.',
  },
  {
    id: 'apapa-tincan',
    name: 'Apapa · Tin Can Corridor',
    shortName: 'Apapa / Tin Can',
    order: 2,
    status: 'active',
    partnerCount: 3,
    svgPathId: 'region-apapa-tincan',
    d: 'M710,312 L792,318 L796,392 L762,404 L708,390 Z',
    labelPosition: { x: 754, y: 332 },
    tier: 'lagos-inset',
    corridorSummary: 'Active port & logistics corridor adjacent to Kirikiri.',
  },
  {
    id: 'badagry-ojo',
    name: 'Ojo · Badagry Axis',
    shortName: 'Ojo / Badagry',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-badagry-ojo',
    d: 'M592,390 L708,390 L692,452 L592,452 Z',
    labelPosition: { x: 646, y: 426 },
    tier: 'lagos-inset',
    corridorSummary: 'Not yet active. Outer western Lagos corridor.',
  },
  {
    id: 'island-lekki',
    name: 'Victoria Island · Lekki',
    shortName: 'VI / Lekki',
    order: 99,
    status: 'unreached',
    partnerCount: 0,
    svgPathId: 'region-island-lekki',
    d: 'M814,328 L906,336 L902,424 L816,422 L808,376 Z',
    labelPosition: { x: 858, y: 378 },
    tier: 'lagos-inset',
    corridorSummary: 'Not yet active. Future Island expansion corridor.',
  },
];

export const DEFAULT_VARA_PINS: VaraPin[] = [
  {
    id: 'pin-kiritech',
    name: 'KiriTech Hub',
    category: 'store',
    regionId: 'kirikiri-hub',
    areaLabel: 'Kirikiri Town, Lagos',
    verified: true,
    coordinates: { x: 642, y: 338 },
    shortNote: 'Chargers, audio gear, and everyday electronics with same-day local pickup.',
    searchHint: 'Gadgets',
  },
  {
    id: 'pin-amina-glow',
    name: 'Amina Glow Studio',
    category: 'store',
    regionId: 'kirikiri-hub',
    areaLabel: 'Kirikiri Road, Lagos',
    verified: true,
    coordinates: { x: 684, y: 362 },
    shortNote: 'Curated skincare essentials and cosmetics sourced from verified distributors.',
    searchHint: 'Skincare',
  },
  {
    id: 'pin-chidi-fix',
    name: 'Chidi QuickFix Electronics',
    category: 'service',
    regionId: 'kirikiri-hub',
    areaLabel: 'Kirikiri Phase 2',
    verified: true,
    coordinates: { x: 628, y: 370 },
    shortNote: 'Phone screen replacement, laptop tune-ups, and same-day diagnostics.',
    searchHint: 'Service',
  },
  {
    id: 'pin-tincan-essentials',
    name: 'TinCan Essentials',
    category: 'store',
    regionId: 'apapa-tincan',
    areaLabel: 'Tin Can Island, Apapa',
    verified: true,
    coordinates: { x: 756, y: 356 },
    shortNote: 'Power banks, surge protectors, and work accessories near the port axis.',
    searchHint: 'Power',
  },
  {
    id: 'pin-dockside-dispatch',
    name: 'Dockside Dispatch Co.',
    category: 'service',
    regionId: 'apapa-tincan',
    areaLabel: 'Apapa Wharf Road',
    verified: true,
    coordinates: { x: 768, y: 384 },
    shortNote: 'Reliable bike dispatch linking Kirikiri, Apapa, and mainland drop-offs.',
    searchHint: 'Delivery',
  },
  {
    id: 'pin-tolu-audio',
    name: 'Tolu Audio & Accessories',
    category: 'seller',
    regionId: 'apapa-tincan',
    areaLabel: 'Marine Beach, Apapa',
    verified: false,
    coordinates: { x: 726, y: 354 },
    shortNote: 'Independent seller carrying studio earbuds, mics, and cables. Verification in review.',
    searchHint: 'Headphones',
  },
  {
    id: 'pin-festac-care',
    name: 'Festac Care Corner',
    category: 'store',
    regionId: 'amuwo-festac',
    areaLabel: '2nd Avenue, Festac',
    verified: true,
    coordinates: { x: 642, y: 268 },
    shortNote: 'Pre-launch partner store joining the upcoming Amuwo-Odofin corridor.',
    searchHint: 'Cosmetics',
  },
  {
    id: 'pin-yaba-desk',
    name: 'Yaba Design & Print Desk',
    category: 'service',
    regionId: 'yaba-surulere',
    areaLabel: 'Sabo, Yaba',
    verified: true,
    coordinates: { x: 748, y: 274 },
    shortNote: 'On-demand branding, printing, and product photography joining in phase 4.',
    searchHint: 'Studio',
  },
  {
    id: 'pin-ikeja-gear',
    name: 'Ikeja Gear Traders',
    category: 'seller',
    regionId: 'ikeja-mainland',
    areaLabel: 'Allen Axis, Ikeja',
    verified: false,
    coordinates: { x: 722, y: 178 },
    shortNote: 'Waitlisted laptop and accessory seller preparing for mainland launch.',
    searchHint: 'Laptop',
  },
  {
    id: 'pin-wuse-atelier',
    name: 'Wuse Mobile Atelier',
    category: 'seller',
    regionId: 'nigeria-abuja',
    areaLabel: 'Wuse II, Abuja',
    verified: true,
    coordinates: { x: 244, y: 290 },
    shortNote: 'Early founding seller anchoring Vara’s upcoming Abuja FCT rollout.',
    searchHint: 'Mobile',
  },
];

export function getDefaultVaraViewState(): VaraViewState {
  return {
    version: VARA_VIEW_SCHEMA_VERSION,
    regions: DEFAULT_VARA_REGIONS,
    pins: DEFAULT_VARA_PINS,
    expansionOrder: DEFAULT_EXPANSION_ORDER,
  };
}

const VALID_STATUSES = new Set<RegionStatus>(['active', 'upcoming', 'unreached']);
const VALID_CATEGORIES = new Set<PinCategory>(['store', 'service', 'seller']);

function isValidRegion(value: unknown): value is VaraRegion {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<VaraRegion>;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    typeof r.name === 'string' &&
    typeof r.shortName === 'string' &&
    typeof r.order === 'number' &&
    typeof r.status === 'string' &&
    VALID_STATUSES.has(r.status as RegionStatus) &&
    typeof r.partnerCount === 'number' &&
    typeof r.svgPathId === 'string' &&
    typeof r.d === 'string' &&
    !!r.labelPosition &&
    typeof r.labelPosition.x === 'number' &&
    typeof r.labelPosition.y === 'number'
  );
}

function isValidPin(value: unknown): value is VaraPin {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<VaraPin>;
  return (
    typeof p.id === 'string' &&
    p.id.length > 0 &&
    typeof p.name === 'string' &&
    typeof p.category === 'string' &&
    VALID_CATEGORIES.has(p.category as PinCategory) &&
    typeof p.regionId === 'string' &&
    typeof p.areaLabel === 'string' &&
    typeof p.verified === 'boolean' &&
    !!p.coordinates &&
    typeof p.coordinates.x === 'number' &&
    typeof p.coordinates.y === 'number' &&
    typeof p.shortNote === 'string'
  );
}

/**
 * Safely hydrates VaraView state from localStorage.
 * Seeds defaults automatically if missing, corrupted, or schema-mismatched,
 * and skips pins referencing unknown regionIds rather than throwing.
 */
export function loadVaraViewState(): VaraViewLoadResult {
  const defaults = getDefaultVaraViewState();

  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      state: defaults,
      usedFallback: true,
      fallbackReason: 'empty',
      skippedPinsCount: 0,
    };
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(VARA_VIEW_STORAGE_KEY);
  } catch {
    return {
      state: defaults,
      usedFallback: true,
      fallbackReason: 'corrupted',
      skippedPinsCount: 0,
    };
  }

  if (!raw) {
    persistVaraViewState(defaults);
    return {
      state: defaults,
      usedFallback: false,
      fallbackReason: null,
      skippedPinsCount: 0,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<VaraViewState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.regions) ||
      !Array.isArray(parsed.pins) ||
      !Array.isArray(parsed.expansionOrder)
    ) {
      persistVaraViewState(defaults);
      return {
        state: defaults,
        usedFallback: true,
        fallbackReason: 'invalid',
        skippedPinsCount: 0,
      };
    }

    const validRegions = parsed.regions.filter(isValidRegion);
    if (validRegions.length === 0) {
      persistVaraViewState(defaults);
      return {
        state: defaults,
        usedFallback: true,
        fallbackReason: 'empty',
        skippedPinsCount: 0,
      };
    }

    const regionIds = new Set(validRegions.map((r) => r.id));
    const structurallyValidPins = parsed.pins.filter(isValidPin);
    const linkedPins = structurallyValidPins.filter((pin) => regionIds.has(pin.regionId));
    const skippedPinsCount = parsed.pins.length - linkedPins.length;

    const validOrder = parsed.expansionOrder.filter(
      (id): id is string => typeof id === 'string' && regionIds.has(id)
    );

    const hydrated: VaraViewState = {
      version: VARA_VIEW_SCHEMA_VERSION,
      regions: validRegions,
      pins: linkedPins,
      expansionOrder: validOrder.length > 0 ? validOrder : DEFAULT_EXPANSION_ORDER.filter((id) => regionIds.has(id)),
    };

    return {
      state: hydrated,
      usedFallback: skippedPinsCount > 0,
      fallbackReason: skippedPinsCount > 0 ? 'invalid' : null,
      skippedPinsCount,
    };
  } catch {
    persistVaraViewState(defaults);
    return {
      state: defaults,
      usedFallback: true,
      fallbackReason: 'corrupted',
      skippedPinsCount: 0,
    };
  }
}

export function persistVaraViewState(state: VaraViewState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(VARA_VIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode write errors
  }
}
