import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Clock,
  MapPin,
  RotateCcw,
  Store,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { loadVaraViewState } from '../../data/varaViewData';
import type {
  PinCategory,
  RegionStatus,
  VaraPin,
  VaraRegion,
  VaraViewLoadResult,
} from '../../types/varaView';

type FilterValue = 'all' | PinCategory;

interface VaraViewProps {
  /** Called when the user clicks "View matching listings" inside a pin inspector */
  onFilterListings?: (pin: VaraPin) => void;
}

const SWEEP_INTERVAL_MS = 240;

const CATEGORY_META: Record<
  PinCategory,
  { label: string; plural: string; icon: typeof Store }
> = {
  store: { label: 'Store', plural: 'Stores', icon: Store },
  service: { label: 'Service', plural: 'Services', icon: Wrench },
  seller: { label: 'Seller', plural: 'Sellers', icon: UserCheck },
};

const STATUS_LABEL: Record<RegionStatus, string> = {
  active: 'Active',
  upcoming: 'Upcoming',
  unreached: 'Not yet active',
};

function getRegionColors(region: VaraRegion, isLit: boolean) {
  if (!isLit || region.status === 'unreached') {
    return {
      fill: '#E9E4DA',
      stroke: '#CBC4B6',
      strokeWidth: 1,
      strokeDasharray: undefined,
      strokeOpacity: 1,
    };
  }
  if (region.status === 'active') {
    return {
      fill: '#C8FF00',
      stroke: '#0D0D0D',
      strokeWidth: 1.75,
      strokeDasharray: undefined,
      strokeOpacity: 1,
    };
  }
  return {
    fill: '#ECF2D6',
    stroke: '#3F4A1E',
    strokeWidth: 1.25,
    strokeDasharray: '4 3',
    strokeOpacity: 0.9,
  };
}

export function VaraView({ onFilterListings }: VaraViewProps) {
  const { user, userRole, isUserAdmin, isEmailVerified } = useAuth();
  const [loadResult] = useState<VaraViewLoadResult>(() => loadVaraViewState());
  const [fallbackDismissed, setFallbackDismissed] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterValue>('all');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [focusedPinId, setFocusedPinId] = useState<string | null>(null);
  const [focusedRegionId, setFocusedRegionId] = useState<string | null>(null);
  const [sweepSeed, setSweepSeed] = useState(0);
  const [hasEnteredView, setHasEnteredView] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const { state } = loadResult;
  const { regions, pins, expansionOrder } = state;

  const [revealedCount, setRevealedCount] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return expansionOrder.length;
    }
    return 0;
  });

  // React to live prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
      if (event.matches) {
        setRevealedCount(expansionOrder.length);
      }
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [expansionOrder.length]);

  // Trigger ordered sweep once section enters viewport (~25% threshold)
  useEffect(() => {
    if (reducedMotion) {
      setRevealedCount(expansionOrder.length);
      setHasEnteredView(true);
      return;
    }
    if (hasEnteredView) return;

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEnteredView, reducedMotion, expansionOrder.length]);

  // Step through expansionOrder with lightweight timeouts (zero per-frame JS loops)
  useEffect(() => {
    if (reducedMotion) {
      setRevealedCount(expansionOrder.length);
      return;
    }
    if (!hasEnteredView) return;

    setRevealedCount(0);
    const timers: number[] = [];

    expansionOrder.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setRevealedCount(idx + 1);
      }, 120 + idx * SWEEP_INTERVAL_MS);
      timers.push(id);
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [hasEnteredView, sweepSeed, reducedMotion, expansionOrder]);

  // Close inspector on Escape
  useEffect(() => {
    if (!selectedPinId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPinId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPinId]);

  const regionMap = useMemo(() => {
    const map = new Map<string, VaraRegion>();
    regions.forEach((region) => map.set(region.id, region));
    return map;
  }, [regions]);

  const litRegionIds = useMemo(() => {
    if (reducedMotion) return new Set(expansionOrder);
    return new Set(expansionOrder.slice(0, revealedCount));
  }, [expansionOrder, revealedCount, reducedMotion]);

  const nigeriaRegions = useMemo(
    () => regions.filter((r) => r.tier === 'nigeria'),
    [regions]
  );
  const lagosRegions = useMemo(
    () => regions.filter((r) => r.tier === 'lagos-inset'),
    [regions]
  );

  // Only keep pins whose regionId resolves cleanly
  const validPins = useMemo(
    () => pins.filter((pin) => regionMap.has(pin.regionId)),
    [pins, regionMap]
  );

  const counts = useMemo(() => {
    const res = { all: validPins.length, store: 0, service: 0, seller: 0 };
    validPins.forEach((pin) => {
      res[pin.category] += 1;
    });
    return res;
  }, [validPins]);

  const regionStats = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let unreached = 0;
    regions.forEach((region) => {
      if (region.status === 'active') active += 1;
      else if (region.status === 'upcoming') upcoming += 1;
      else unreached += 1;
    });
    return { active, upcoming, unreached };
  }, [regions]);

  const orderedCorridors = useMemo(() => {
    return expansionOrder
      .map((id) => regionMap.get(id))
      .filter((r): r is VaraRegion => Boolean(r));
  }, [expansionOrder, regionMap]);

  const selectedPin = useMemo(
    () => validPins.find((p) => p.id === selectedPinId) ?? null,
    [validPins, selectedPinId]
  );

  const selectedPinRegion = selectedPin ? regionMap.get(selectedPin.regionId) ?? null : null;

  const handleReplay = useCallback(() => {
    if (reducedMotion) {
      setRevealedCount(expansionOrder.length);
      return;
    }
    setFocusedRegionId(null);
    setHasEnteredView(true);
    setSweepSeed((n) => n + 1);
  }, [reducedMotion, expansionOrder.length]);

  const handlePinSelect = useCallback((pin: VaraPin) => {
    setSelectedPinId((prev) => (prev === pin.id ? null : pin.id));
    setFocusedRegionId(pin.regionId);
  }, []);

  const handleCorridorRowClick = useCallback(
    (region: VaraRegion) => {
      setFocusedRegionId(region.id);
      const firstPin = validPins.find(
        (p) => p.regionId === region.id && (activeFilter === 'all' || p.category === activeFilter)
      );
      if (firstPin) {
        setSelectedPinId(firstPin.id);
      } else {
        setSelectedPinId(null);
      }
    },
    [validPins, activeFilter]
  );

  const filterButtons: { value: FilterValue; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'store', label: 'Stores', count: counts.store },
    { value: 'service', label: 'Services', count: counts.service },
    { value: 'seller', label: 'Sellers', count: counts.seller },
  ];

  const fallbackMessage = useMemo(() => {
    if (!loadResult.usedFallback) return null;
    if (loadResult.fallbackReason === 'corrupted') {
      return 'Saved coverage data could not be read. Reset to 0 partners and Vara’s default rollout map.';
    }
    if (loadResult.skippedPinsCount > 0) {
      return `Loaded saved coverage data. Skipped ${loadResult.skippedPinsCount} ${
        loadResult.skippedPinsCount === 1 ? 'pin' : 'pins'
      } with an unknown region reference.`;
    }
    return 'No valid saved coverage state was found. Showing 0 partners across Vara’s rollout map.';
  }, [loadResult]);

  const sweepComplete = reducedMotion || revealedCount >= expansionOrder.length;
  const hasPartners = validPins.length > 0;
  const onboardingCta = isUserAdmin
    ? { to: '/admin', label: 'Open admin intake' }
    : user && userRole === 'vendor' && isEmailVerified
    ? { to: '/vendor', label: 'Open vendor portal' }
    : { to: '/auth', label: 'Register as a partner' };

  return (
    <section
      id="varaview"
      ref={sectionRef}
      aria-labelledby="varaview-heading"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-14"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b-[1.5px] border-[#0D0D0D]/15">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold text-[#525252] tracking-wide">
            VaraView · Coverage & Rollout Map
          </p>
          <h2
            id="varaview-heading"
            className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0D0D0D] tracking-[-0.03em] leading-[1.1]"
            style={{ textWrap: 'balance' }}
          >
            Vara, growing everyday.
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] text-[#525252] leading-relaxed">
            {hasPartners
              ? 'Active partner zones are lit in lime, upcoming rollout corridors are outlined, and every uncolored region marks where Vara has not expanded yet.'
              : 'Launch corridors are lit in lime, upcoming rollout zones are outlined, and every uncolored region marks where Vara has not expanded yet. Onboarding opens at launch.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[2.3]" />
            <span>Replay sweep</span>
          </button>
        </div>
      </div>

      {/* Unboxed Quantitative Coverage Summary */}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-semibold text-[#525252] tabular-nums">
        <span>
          <strong className="text-[#0D0D0D]">{regionStats.active}</strong>{' '}
          {hasPartners ? 'active zones' : 'launch corridors'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-[#0D0D0D]">{regionStats.upcoming}</strong> upcoming corridors
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-[#0D0D0D]">{regionStats.unreached}</strong> not yet active
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-[#0D0D0D]">{validPins.length}</strong>{' '}
          {validPins.length === 1 ? 'active partner' : 'active partners'}
        </span>
      </div>

      {/* Optional Fallback Notice (empty/corrupted localStorage or invalid pin refs) */}
      {fallbackMessage && !fallbackDismissed && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 px-4 py-2.5 bg-[#FFF8E1] border-[1.5px] border-[#0D0D0D] rounded-lg text-xs sm:text-sm font-medium text-[#0D0D0D]"
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{fallbackMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setFallbackDismissed(true)}
            aria-label="Dismiss notice"
            className="p-1 rounded hover:bg-black/10 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Category Filter Buttons */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          role="tablist"
          aria-label="Filter mapped partners by category"
        >
          {filterButtons.map((btn) => {
            const selected = activeFilter === btn.value;
            return (
              <button
                key={btn.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveFilter(btn.value);
                  if (selectedPin && btn.value !== 'all' && selectedPin.category !== btn.value) {
                    setSelectedPinId(null);
                  }
                }}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded-lg border-[1.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
                  selected
                    ? 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]'
                    : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/30 hover:border-[#0D0D0D]'
                }`}
              >
                <span>{btn.label}</span>
                <span className="tabular-nums opacity-75">{btn.count}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-[#525252]">
          {!sweepComplete
            ? 'Lighting launch & upcoming corridors…'
            : hasPartners
            ? 'Sweep complete · Select any pin to inspect'
            : 'Sweep complete · 0 active partners yet'}
        </p>
      </div>

      {/* Main Map + Inspector Grid */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Dominant Inline SVG Coverage Map */}
        <div className="lg:col-span-8 bg-white border-[1.5px] border-[#0D0D0D] rounded-xl overflow-hidden flex flex-col">
          <div className="relative flex-1 bg-[#FAF8F3] p-2 sm:p-4">
            <svg
              viewBox="0 0 960 520"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label={
                hasPartners
                  ? 'VaraView coverage map showing active Kirikiri and Apapa hubs in Lagos, upcoming rollout corridors, and uncolored areas across Nigeria'
                  : 'VaraView rollout map showing planned Kirikiri and Apapa launch corridors in Lagos, upcoming expansion zones, and uncolored areas across Nigeria with 0 active partners yet'
              }
              className="w-full h-auto block select-none"
            >
              {/* Frame Headers */}
              <text
                x="44"
                y="38"
                fontSize="12"
                fontWeight="700"
                fill="#525252"
                letterSpacing="0.02em"
              >
                Nigeria Footprint
              </text>
              <text
                x="44"
                y="54"
                fontSize="10.5"
                fontWeight="500"
                fill="#737373"
              >
                Uncolored regions represent areas not yet active
              </text>

              {/* Dashed Callout Leader Lines linking SW Lagos on Nigeria map to Metro Inset */}
              <line
                x1="96"
                y1="382"
                x2="566"
                y2="112"
                stroke="#B8B0A2"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="96"
                y1="382"
                x2="566"
                y2="484"
                stroke="#B8B0A2"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* Nigeria National Corridors */}
              <g id="layer-nigeria-regions">
                {nigeriaRegions.map((region) => {
                  const isLit = litRegionIds.has(region.id);
                  const style = getRegionColors(region, isLit);
                  const isFocused = focusedRegionId === region.id;
                  return (
                    <g key={region.id}>
                      <path
                        id={region.svgPathId}
                        d={region.d}
                        fill={style.fill}
                        stroke={isFocused ? '#0D0D0D' : style.stroke}
                        strokeWidth={isFocused ? 2 : style.strokeWidth}
                        strokeDasharray={style.strokeDasharray}
                        strokeOpacity={style.strokeOpacity}
                        strokeLinejoin="round"
                        style={{
                          transition:
                            'fill 420ms cubic-bezier(0.16, 1, 0.3, 1), stroke 360ms ease, stroke-opacity 360ms ease',
                        }}
                      />
                      <text
                        x={region.labelPosition.x}
                        y={region.labelPosition.y}
                        textAnchor="middle"
                        fontSize={region.status === 'unreached' ? '9.5' : '10'}
                        fontWeight={region.status === 'unreached' ? '500' : '700'}
                        fill={
                          region.status === 'unreached'
                            ? '#7B7468'
                            : isLit
                            ? '#0D0D0D'
                            : '#7B7468'
                        }
                        pointerEvents="none"
                        style={{ transition: 'fill 360ms ease' }}
                      >
                        {region.shortName}
                      </text>
                    </g>
                  );
                })}

                {/* SW Lagos Anchor Marker on main Nigeria map */}
                <g>
                  <path
                    d="M66,352 L104,378 L104,396 L68,396 Z"
                    fill={litRegionIds.has('kirikiri-hub') ? '#C8FF00' : '#E9E4DA'}
                    stroke="#0D0D0D"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    style={{ transition: 'fill 380ms ease' }}
                  />
                  <circle cx="88" cy="382" r="4" fill="#0D0D0D" />
                  <text
                    x="86"
                    y="416"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#0D0D0D"
                    pointerEvents="none"
                  >
                    Lagos
                  </text>
                </g>
              </g>

              {/* Lagos Metro Detail Inset Frame */}
              <g id="layer-lagos-inset">
                <text
                  x="566"
                  y="94"
                  fontSize="12"
                  fontWeight="700"
                  fill="#0D0D0D"
                  letterSpacing="0.02em"
                >
                  Lagos Metro Detail
                </text>
                <text
                  x="566"
                  y="107"
                  fontSize="10"
                  fontWeight="500"
                  fill="#737373"
                >
                  Anchor hub & adjacent rollout corridors
                </text>

                <rect
                  x="566"
                  y="116"
                  width="362"
                  height="368"
                  rx="10"
                  fill="#F2EEE5"
                  stroke="#0D0D0D"
                  strokeWidth="1.25"
                />

                {/* Subtle lagoon / waterway channel cue between mainland & island */}
                <text
                  x="860"
                  y="286"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="500"
                  fill="#9A9284"
                  pointerEvents="none"
                >
                  Lagos Lagoon
                </text>

                {lagosRegions.map((region) => {
                  const isLit = litRegionIds.has(region.id);
                  const style = getRegionColors(region, isLit);
                  const isFocused = focusedRegionId === region.id;
                  return (
                    <g key={region.id}>
                      <path
                        id={region.svgPathId}
                        d={region.d}
                        fill={style.fill}
                        stroke={isFocused ? '#0D0D0D' : style.stroke}
                        strokeWidth={isFocused ? 2.2 : style.strokeWidth}
                        strokeDasharray={style.strokeDasharray}
                        strokeOpacity={style.strokeOpacity}
                        strokeLinejoin="round"
                        onClick={() => handleCorridorRowClick(region)}
                        style={{
                          cursor: 'pointer',
                          transition:
                            'fill 420ms cubic-bezier(0.16, 1, 0.3, 1), stroke 360ms ease, stroke-opacity 360ms ease',
                        }}
                      />
                      <text
                        x={region.labelPosition.x}
                        y={region.labelPosition.y}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={region.status === 'active' ? '800' : '600'}
                        fill={
                          region.status === 'unreached'
                            ? '#7B7468'
                            : isLit
                            ? '#0D0D0D'
                            : '#7B7468'
                        }
                        pointerEvents="none"
                        style={{ transition: 'fill 360ms ease' }}
                      >
                        {region.shortName}
                      </text>
                    </g>
                  );
                })}

                <text
                  x="584"
                  y="472"
                  fontSize="9"
                  fontWeight="500"
                  fill="#8C8476"
                  pointerEvents="none"
                >
                  Expansion sequence: Kirikiri Hub → Apapa → Festac → Yaba → Ikeja
                </text>
              </g>

              {/* Interactive Partner Pins (shape + contrast differentiated) */}
              <g id="layer-vara-pins">
                {validPins.map((pin) => {
                  const region = regionMap.get(pin.regionId);
                  if (!region) return null;

                  const isRegionLit =
                    litRegionIds.has(pin.regionId) || region.status === 'unreached';
                  const matchesFilter = activeFilter === 'all' || pin.category === activeFilter;
                  const isSelected = selectedPinId === pin.id;
                  const isPinFocused = focusedPinId === pin.id;
                  const isVisible = isRegionLit;

                  const targetOpacity = !isVisible ? 0 : matchesFilter ? 1 : 0.14;
                  const targetScale = !isVisible ? 0.55 : isSelected ? 1.24 : 1;

                  const { x, y } = pin.coordinates;
                  const catLabel = CATEGORY_META[pin.category].label;
                  const ariaText = `${pin.name}, ${catLabel} in ${pin.areaLabel}${
                    pin.verified ? ', verified' : ', pending verification'
                  }`;

                  return (
                    <g
                      key={pin.id}
                      role="button"
                      tabIndex={matchesFilter && isVisible ? 0 : -1}
                      aria-label={ariaText}
                      aria-pressed={isSelected}
                      onClick={() => handlePinSelect(pin)}
                      onFocus={() => setFocusedPinId(pin.id)}
                      onBlur={() => setFocusedPinId((prev) => (prev === pin.id ? null : prev))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handlePinSelect(pin);
                        }
                      }}
                      style={{
                        transform: `translate(${x}px, ${y}px) scale(${targetScale})`,
                        transformOrigin: '0 0',
                        opacity: targetOpacity,
                        pointerEvents: matchesFilter && isVisible ? 'auto' : 'none',
                        cursor: matchesFilter && isVisible ? 'pointer' : 'default',
                        transition:
                          'opacity 280ms ease, transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                        outline: 'none',
                      }}
                      className="focus-visible:outline-none group"
                    >
                      {/* Accessible hit target */}
                      <circle cx="0" cy="0" r="16" fill="transparent" />

                      {/* Keyboard focus ring */}
                      {isPinFocused && (
                        <circle
                          cx="0"
                          cy="0"
                          r="16"
                          fill="none"
                          stroke="#0D0D0D"
                          strokeWidth="1.5"
                          strokeDasharray="3 2"
                        />
                      )}

                      {/* Selection ring */}
                      {isSelected && (
                        <circle
                          cx="0"
                          cy="0"
                          r="13"
                          fill="none"
                          stroke="#0D0D0D"
                          strokeWidth="2"
                        />
                      )}

                      {pin.category === 'store' && (
                        <>
                          <rect
                            x="-7"
                            y="-7"
                            width="14"
                            height="14"
                            rx="2.5"
                            fill="#0D0D0D"
                            stroke="#FFFFFF"
                            strokeWidth="1.4"
                          />
                          <rect x="-2.6" y="-2.6" width="5.2" height="5.2" rx="0.8" fill="#C8FF00" />
                        </>
                      )}

                      {pin.category === 'service' && (
                        <>
                          <rect
                            x="-6.5"
                            y="-6.5"
                            width="13"
                            height="13"
                            rx="1.5"
                            transform="rotate(45)"
                            fill="#FFFFFF"
                            stroke="#0D0D0D"
                            strokeWidth="2"
                          />
                          <circle cx="0" cy="0" r="2.3" fill="#0D0D0D" />
                        </>
                      )}

                      {pin.category === 'seller' && (
                        <>
                          <circle
                            cx="0"
                            cy="0"
                            r="7"
                            fill="#0D0D0D"
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                          <circle cx="0" cy="0" r="2.4" fill="#FFFFFF" />
                        </>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Honest Non-Blocking Pre-Launch Empty State Panel */}
          {!hasPartners && (
            <div
              role="status"
              className="px-4 py-3 bg-[#F7F5F0] border-t-[1.5px] border-[#0D0D0D]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0D0D0D]">
                  0 active partners yet — onboarding starts at launch.
                </p>
                <p className="text-xs text-[#525252]">
                  No sample pins or unverified counts are displayed here. Pins appear as real
                  partners join.
                </p>
              </div>
              <Link
                to={onboardingCta.to}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-extrabold text-[#0D0D0D] bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] rounded-lg hover:bg-[#B9EE00] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{onboardingCta.label}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Clean Inline Map Legend */}
          <div className="px-4 py-3 bg-white border-t-[1.5px] border-[#0D0D0D]/15 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[#525252]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-[#C8FF00] border border-[#0D0D0D]" aria-hidden="true" />
                <span>{hasPartners ? 'Active zone' : 'Launch corridor'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-[#ECF2D6] border border-dashed border-[#3F4A1E]" aria-hidden="true" />
                <span>Upcoming corridor</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-[#E9E4DA] border border-[#CBC4B6]" aria-hidden="true" />
                <span>Not yet active</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#0D0D0D] rounded-[2px]" aria-hidden="true" />
                <span>Store</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-white border-[1.5px] border-[#0D0D0D] rotate-45 inline-block" aria-hidden="true" />
                <span>Service</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#0D0D0D] rounded-full" aria-hidden="true" />
                <span>Seller</span>
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Inspector / Rollout Sequence Rail (flows cleanly below map on mobile) */}
        <aside
          aria-live="polite"
          className="lg:col-span-4 bg-white border-[1.5px] border-[#0D0D0D] rounded-xl p-5 flex flex-col justify-between min-w-0"
        >
          {selectedPin && selectedPinRegion ? (
            <div className="flex flex-col h-full">
              <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#0D0D0D]/15">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#525252]">
                    {CATEGORY_META[selectedPin.category].label}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span>{STATUS_LABEL[selectedPinRegion.status]}</span>
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold text-[#0D0D0D] leading-snug">
                    {selectedPin.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPinId(null)}
                  aria-label="Close partner details"
                  className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-[#0D0D0D]/20 text-[#0D0D0D] hover:bg-[#F7F5F0] shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-[#3F3F46] flex-1">
                <div className="flex items-center gap-2 font-semibold text-[#0D0D0D]">
                  {selectedPin.verified ? (
                    <>
                      <BadgeCheck className="w-4 h-4 text-[#0D0D0D] shrink-0" />
                      <span>Verified partner</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 text-[#525252] shrink-0" />
                      <span className="text-[#525252]">Pending verification</span>
                    </>
                  )}
                </div>

                <div className="flex items-start gap-2 text-xs sm:text-sm text-[#525252]">
                  <MapPin className="w-4 h-4 text-[#0D0D0D] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0D0D0D]">{selectedPin.areaLabel}</strong>
                    <br />
                    {selectedPinRegion.name}
                  </span>
                </div>

                <p className="pt-1 leading-relaxed text-[#3F3F46]">{selectedPin.shortNote}</p>

                <p className="text-xs text-[#737373] pt-2 border-t border-[#0D0D0D]/10">
                  {selectedPinRegion.corridorSummary}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#0D0D0D]/15 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onFilterListings?.(selectedPin)}
                  className="vara-btn-accent w-full min-h-[42px] px-4 py-2 text-sm font-extrabold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>View matching listings</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPinId(null)}
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs font-bold text-[#525252] hover:text-[#0D0D0D] transition-colors cursor-pointer"
                >
                  Back to rollout sequence
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="pb-3 border-b border-[#0D0D0D]/15">
                <h3 className="text-base font-extrabold text-[#0D0D0D]">Rollout sequence</h3>
                <p className="mt-0.5 text-xs text-[#525252]">
                  {hasPartners
                    ? 'Ordered path from our Kirikiri anchor hub outward. Select a zone or pin to inspect details.'
                    : 'Ordered rollout path from Kirikiri outward. Every zone starts at 0 partners until launch onboarding begins.'}
                </p>
              </div>

              <ol className="mt-3 divide-y divide-[#0D0D0D]/10 flex-1">
                {orderedCorridors.map((corridor, idx) => {
                  const isLit = litRegionIds.has(corridor.id);
                  const isFocused = focusedRegionId === corridor.id;
                  const statusText =
                    corridor.status === 'active' && !hasPartners
                      ? 'Launch corridor'
                      : STATUS_LABEL[corridor.status];
                  return (
                    <li key={corridor.id}>
                      <button
                        type="button"
                        onClick={() => handleCorridorRowClick(corridor)}
                        className={`w-full text-left py-2.5 px-2 -mx-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isFocused ? 'bg-[#F7F5F0]' : 'hover:bg-[#F7F5F0]/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`text-xs font-extrabold tabular-nums w-5 text-center shrink-0 transition-opacity duration-300 ${
                              isLit ? 'text-[#0D0D0D] opacity-100' : 'text-[#A3A3A3] opacity-60'
                            }`}
                          >
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0D0D0D] truncate">
                              {corridor.shortName}
                            </p>
                            <p className="text-[11px] text-[#737373] truncate tabular-nums">
                              {statusText} · {corridor.partnerCount}{' '}
                              {corridor.partnerCount === 1 ? 'partner' : 'partners'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`w-2.5 h-2.5 rounded-[2px] shrink-0 border transition-colors duration-300 ${
                            !isLit
                              ? 'bg-[#E9E4DA] border-[#CBC4B6]'
                              : corridor.status === 'active'
                              ? 'bg-[#C8FF00] border-[#0D0D0D]'
                              : 'bg-[#ECF2D6] border-dashed border-[#3F4A1E]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>

              <p className="mt-4 pt-3 border-t border-[#0D0D0D]/15 text-[11px] text-[#737373] leading-relaxed">
                Unlisted states across Nigeria remain uncolored until real partners launch there.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
