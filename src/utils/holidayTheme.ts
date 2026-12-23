export type HolidayId =
  | 'christmas'
  | 'newyear'
  | 'valentine'
  | 'independence'
  | 'eid-fitr'
  | 'eid-adha'
  | 'easter';

export type HolidayEffect = 'snow' | 'none';

export interface HolidayTheme {
  id: HolidayId;
  name: string;
  bannerText: string;
  badgeEmoji: string;
  accentColor: string;
  bannerBg: string;
  bannerTextColor: string;
  effect: HolidayEffect;
}

export interface HolidayDateRange {
  /** Inclusive start date in YYYY-MM-DD format */
  start: string;
  /** Inclusive end date in YYYY-MM-DD format */
  end: string;
}

/**
 * Editable date ranges for floating holidays (update each year as needed).
 */
export const FLOATING_HOLIDAY_DATES: Partial<Record<HolidayId, HolidayDateRange[]>> = {
  'eid-fitr': [
    { start: '2026-03-19', end: '2026-03-22' },
    { start: '2027-03-09', end: '2027-03-12' },
    { start: '2028-02-26', end: '2028-02-29' },
  ],
  'eid-adha': [
    { start: '2026-05-26', end: '2026-05-29' },
    { start: '2027-05-15', end: '2027-05-18' },
    { start: '2028-05-04', end: '2028-05-07' },
  ],
  easter: [
    { start: '2026-04-03', end: '2026-04-06' },
    { start: '2027-03-26', end: '2027-03-29' },
    { start: '2028-04-14', end: '2028-04-17' },
  ],
};

export const HOLIDAY_THEMES: Record<HolidayId, HolidayTheme> = {
  christmas: {
    id: 'christmas',
    name: 'Christmas',
    bannerText: "Season's greetings from Vara",
    badgeEmoji: '🎄',
    accentColor: '#B91C1C', // Festive crimson red (paired with pine/gold banner)
    bannerBg: '#143326', // Deep festive pine green
    bannerTextColor: '#FEF3C7', // Warm gold-tinted cream
    effect: 'snow',
  },
  newyear: {
    id: 'newyear',
    name: 'New Year',
    bannerText: "Happy New Year! Here's to a great semester.",
    badgeEmoji: '✨',
    accentColor: '#D4AF37', // Celebration gold
    bannerBg: '#0B132B', // Midnight navy
    bannerTextColor: '#FDE68A', // Soft gold text
    effect: 'none',
  },
  valentine: {
    id: 'valentine',
    name: "Valentine's Week",
    bannerText: 'Love is in the air — gift smart on Vara.',
    badgeEmoji: '💗',
    accentColor: '#E11D48', // Soft crisp rose
    bannerBg: '#FFF1F2', // Blush tint
    bannerTextColor: '#881337', // Deep rose ink for strong contrast
    effect: 'none',
  },
  independence: {
    id: 'independence',
    name: 'Independence Day',
    bannerText: 'Happy Independence Day!',
    badgeEmoji: '🇳🇬',
    accentColor: '#008751', // Official Nigeria green
    bannerBg: '#008751',
    bannerTextColor: '#FFFFFF',
    effect: 'none',
  },
  'eid-fitr': {
    id: 'eid-fitr',
    name: 'Eid al-Fitr',
    bannerText: 'Eid Mubarak from Vara — celebrate with your community.',
    badgeEmoji: '🌙',
    accentColor: '#0F766E',
    bannerBg: '#0D2B2A',
    bannerTextColor: '#FEF3C7',
    effect: 'none',
  },
  'eid-adha': {
    id: 'eid-adha',
    name: 'Eid al-Adha',
    bannerText: 'Eid Mubarak! Wishing you joy and blessings.',
    badgeEmoji: '🕌',
    accentColor: '#B45309',
    bannerBg: '#1C1917',
    bannerTextColor: '#FDE68A',
    effect: 'none',
  },
  easter: {
    id: 'easter',
    name: 'Easter',
    bannerText: 'Happy Easter from Vara — wishing you a bright season.',
    badgeEmoji: '🌼',
    accentColor: '#7C3AED',
    bannerBg: '#F5F3FF',
    bannerTextColor: '#4C1D95',
    effect: 'none',
  },
};

const HOLIDAY_ALIASES: Record<string, HolidayId> = {
  christmas: 'christmas',
  xmas: 'christmas',
  newyear: 'newyear',
  'new-year': 'newyear',
  new_year: 'newyear',
  valentine: 'valentine',
  valentines: 'valentine',
  independence: 'independence',
  nigeria: 'independence',
  'eid-fitr': 'eid-fitr',
  eid_fitr: 'eid-fitr',
  eid: 'eid-fitr',
  'eid-adha': 'eid-adha',
  eid_adha: 'eid-adha',
  easter: 'easter',
};

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isInFloatingRanges(id: HolidayId, isoDate: string): boolean {
  const ranges = FLOATING_HOLIDAY_DATES[id];
  if (!ranges || ranges.length === 0) return false;
  return ranges.some((range) => isoDate >= range.start && isoDate <= range.end);
}

/**
 * Returns the active holiday theme based on URL preview override (`?holiday=...`)
 * or the current local date. Returns `null` for the default Vara theme.
 */
export function getActiveHolidayTheme(
  date: Date = new Date(),
  searchQuery?: string
): HolidayTheme | null {
  // 1. Check URL query override (`?holiday=christmas|newyear|valentine|independence|eid-fitr|eid-adha|easter|none`)
  const rawSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
      ? window.location.search
      : '';

  if (rawSearch) {
    try {
      const params = new URLSearchParams(rawSearch);
      const override = params.get('holiday')?.trim().toLowerCase();
      if (override) {
        if (override === 'none' || override === 'off' || override === 'default') {
          return null;
        }
        const mapped = HOLIDAY_ALIASES[override];
        if (mapped) {
          return HOLIDAY_THEMES[mapped];
        }
      }
    } catch {
      // Ignore malformed query strings
    }
  }

  // 2. Check fixed annual holiday windows (month is 1-12, day is 1-31)
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Christmas: Dec 1 – Dec 26
  if (month === 12 && day >= 1 && day <= 26) {
    return HOLIDAY_THEMES.christmas;
  }

  // New Year: Dec 27 – Jan 5
  if ((month === 12 && day >= 27) || (month === 1 && day <= 5)) {
    return HOLIDAY_THEMES.newyear;
  }

  // Valentine's Week: Feb 10 – Feb 15
  if (month === 2 && day >= 10 && day <= 15) {
    return HOLIDAY_THEMES.valentine;
  }

  // Nigeria Independence Day: Oct 1 – Oct 2
  if (month === 10 && day >= 1 && day <= 2) {
    return HOLIDAY_THEMES.independence;
  }

  // 3. Check floating holiday explicit YYYY-MM-DD ranges
  const isoDate = toIsoDate(date);
  for (const id of Object.keys(FLOATING_HOLIDAY_DATES) as HolidayId[]) {
    if (isInFloatingRanges(id, isoDate)) {
      return HOLIDAY_THEMES[id];
    }
  }

  return null;
}
