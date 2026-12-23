export type HolidayId =
  | 'newyear'
  | 'workers'
  | 'democracy'
  | 'independence'
  | 'christmas'
  | 'boxing'
  | 'eid-fitr'
  | 'good-friday'
  | 'easter-monday'
  | 'eid-adha'
  | 'eid-mawlid';

export type HolidayEffect =
  | 'snow'
  | 'snow-silver'
  | 'fireworks'
  | 'sparks'
  | 'ribbons-green-gold'
  | 'confetti-ng'
  | 'crescent-stars'
  | 'light-beams'
  | 'bloom-sparkles'
  | 'lanterns'
  | 'geometric-stars';

export interface HolidayTheme {
  id: HolidayId;
  name: string;
  shortLabel: string;
  bannerText: string;
  badgeEmoji: string;
  /** Primary holiday color -> --holiday-primary & --holiday-accent */
  accentColor: string;
  /** Secondary highlight -> --holiday-secondary */
  secondaryColor: string;
  /** Soft translucent glow color -> --holiday-glow */
  glowColor: string;
  /** Full-width gradient background for top banner */
  bannerBg: string;
  /** High-contrast text color for banner */
  bannerTextColor: string;
  /** Subtle radial atmospheric tint behind particles */
  backdropTint: string;
  /** Stronger frosted blur atmosphere (e.g. Christmas & Boxing Day) */
  frostedBlur: boolean;
  /** Particle animation style on the 60fps canvas */
  effect: HolidayEffect;
  /** Palette used for particles, afterimage trails, and 3s glitter burst */
  particleColors: string[];
}

export interface HolidayDateRange {
  /** Inclusive start date in YYYY-MM-DD format */
  start: string;
  /** Inclusive end date in YYYY-MM-DD format */
  end: string;
}

/**
 * Floating Nigerian public holidays (explicit YYYY-MM-DD windows).
 * Update dates annually as official announcements/moon sightings are confirmed.
 */
export const FLOATING_HOLIDAY_DATES: Partial<Record<HolidayId, HolidayDateRange[]>> = {
  // 7. Eid al-Fitr (End of Ramadan — 2-day holiday window)
  'eid-fitr': [
    { start: '2026-03-20', end: '2026-03-21' },
    // TODO: confirm official Nigerian FG moon-sighting / declaration date for 2027
    { start: '2027-03-09', end: '2027-03-10' },
    { start: '2028-02-26', end: '2028-02-27' },
  ],
  // 8. Good Friday (Friday before Easter Sunday)
  'good-friday': [
    { start: '2026-04-03', end: '2026-04-03' },
    // TODO: confirm official Nigerian FG moon-sighting / declaration date for 2027
    { start: '2027-03-26', end: '2027-03-26' },
    { start: '2028-04-14', end: '2028-04-14' },
  ],
  // 9. Easter Monday (Day after Easter Sunday)
  'easter-monday': [
    { start: '2026-04-06', end: '2026-04-06' },
    // TODO: confirm official Nigerian FG moon-sighting / declaration date for 2027
    { start: '2027-03-29', end: '2027-03-29' },
    { start: '2028-04-17', end: '2028-04-17' },
  ],
  // 10. Eid al-Adha / Eid el-Kabir (Feast of Sacrifice — 2-day holiday window)
  'eid-adha': [
    { start: '2026-05-27', end: '2026-05-28' },
    // TODO: confirm official Nigerian FG moon-sighting / declaration date for 2027
    { start: '2027-05-16', end: '2027-05-17' },
    { start: '2028-05-05', end: '2028-05-06' },
  ],
  // 11. Eid al-Mawlid (Birth of Prophet Muhammad)
  'eid-mawlid': [
    { start: '2026-08-25', end: '2026-08-26' },
    // TODO: confirm official Nigerian FG moon-sighting / declaration date for 2027
    { start: '2027-08-14', end: '2027-08-15' },
    { start: '2028-08-03', end: '2028-08-04' },
  ],
};

export const HOLIDAY_THEMES: Record<HolidayId, HolidayTheme> = {
  // 1. New Year's Day (Dec 31 – Jan 2)
  newyear: {
    id: 'newyear',
    name: "New Year's Day",
    shortLabel: 'Happy New Year',
    bannerText: "Happy New Year! Here's to bold wins and fresh starts on Vara.",
    badgeEmoji: '🎆',
    accentColor: '#FBBF24',
    secondaryColor: '#FEF3C7',
    glowColor: 'rgba(251, 191, 36, 0.55)',
    bannerBg: 'linear-gradient(90deg, #090E1A 0%, #0F172A 45%, #1E293B 75%, #0F172A 100%)',
    bannerTextColor: '#FEF3C7',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(15, 23, 42, 0.38) 0%, rgba(251, 191, 36, 0.12) 45%, transparent 78%)',
    frostedBlur: true,
    effect: 'fireworks',
    particleColors: ['#FBBF24', '#FDE68A', '#FFFFFF', '#F59E0B', '#E2E8F0'],
  },

  // 2. Workers' Day (May 1)
  workers: {
    id: 'workers',
    name: "Workers' Day",
    shortLabel: "Workers' Day",
    bannerText: "Happy Workers' Day — celebrating every builder, maker, and hustler.",
    badgeEmoji: '🛠️',
    accentColor: '#F59E0B',
    secondaryColor: '#DC2626',
    glowColor: 'rgba(245, 158, 11, 0.52)',
    bannerBg: 'linear-gradient(90deg, #1E1B4B 0%, #312E81 48%, #7F1D1D 100%)',
    bannerTextColor: '#FEF3C7',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(30, 27, 75, 0.32) 0%, rgba(245, 158, 11, 0.12) 48%, transparent 78%)',
    frostedBlur: false,
    effect: 'sparks',
    particleColors: ['#F59E0B', '#FCD34D', '#EF4444', '#FFFFFF'],
  },

  // 3. Democracy Day (June 12)
  democracy: {
    id: 'democracy',
    name: 'Democracy Day',
    shortLabel: 'June 12',
    bannerText: 'Happy Democracy Day — proud of our voice, unity, and resilience.',
    badgeEmoji: '🌿',
    accentColor: '#10B981',
    secondaryColor: '#FACC15',
    glowColor: 'rgba(16, 185, 129, 0.5)',
    bannerBg: 'linear-gradient(90deg, #064E3B 0%, #047857 52%, #065F46 100%)',
    bannerTextColor: '#FFFFFF',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(6, 78, 59, 0.32) 0%, rgba(250, 204, 21, 0.12) 46%, transparent 76%)',
    frostedBlur: false,
    effect: 'ribbons-green-gold',
    particleColors: ['#10B981', '#FFFFFF', '#FACC15', '#34D399'],
  },

  // 4. Independence Day (Oct 1 – Oct 2)
  independence: {
    id: 'independence',
    name: 'Independence Day',
    shortLabel: 'Nigeria @ Independence',
    bannerText: 'Happy Independence Day, Nigeria! Shop proudly, build boldly.',
    badgeEmoji: '🇳🇬',
    accentColor: '#008751',
    secondaryColor: '#FFFFFF',
    glowColor: 'rgba(0, 135, 81, 0.55)',
    bannerBg: 'linear-gradient(90deg, #005C36 0%, #008751 35%, #00A865 55%, #008751 75%, #005C36 100%)',
    bannerTextColor: '#FFFFFF',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(0, 135, 81, 0.28) 0%, rgba(255, 255, 255, 0.12) 45%, transparent 76%)',
    frostedBlur: false,
    effect: 'confetti-ng',
    particleColors: ['#008751', '#FFFFFF', '#10B981', '#ECFDF5', '#FDE047'],
  },

  // 5. Christmas Day (active Dec 1 – Dec 25)
  christmas: {
    id: 'christmas',
    name: 'Christmas Day',
    shortLabel: 'Merry Christmas',
    bannerText: "Season's greetings from Vara — wishing you warmth, joy, and festive deals.",
    badgeEmoji: '🎄',
    accentColor: '#FBBF24',
    secondaryColor: '#DC2626',
    glowColor: 'rgba(251, 191, 36, 0.58)',
    bannerBg: 'linear-gradient(90deg, #7F1D1D 0%, #14532D 42%, #0F3D24 62%, #7F1D1D 100%)',
    bannerTextColor: '#FEF3C7',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(15, 23, 42, 0.34) 0%, rgba(20, 83, 45, 0.22) 38%, rgba(127, 29, 29, 0.12) 62%, transparent 82%)',
    frostedBlur: true,
    effect: 'snow',
    particleColors: ['#FFFFFF', '#E0F2FE', '#FDE68A', '#FBBF24'],
  },

  // 6. Boxing Day (Dec 26)
  boxing: {
    id: 'boxing',
    name: 'Boxing Day',
    shortLabel: 'Boxing Day',
    bannerText: 'Happy Boxing Day — unwrap gifting magic and post-Christmas savings.',
    badgeEmoji: '🎁',
    accentColor: '#E2E8F0',
    secondaryColor: '#DC2626',
    glowColor: 'rgba(226, 232, 240, 0.55)',
    bannerBg: 'linear-gradient(90deg, #065F46 0%, #047857 50%, #991B1B 100%)',
    bannerTextColor: '#F8FAFC',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(6, 95, 70, 0.28) 0%, rgba(226, 232, 240, 0.15) 45%, transparent 78%)',
    frostedBlur: true,
    effect: 'snow-silver',
    particleColors: ['#FFFFFF', '#E2E8F0', '#FDE68A', '#FCA5A5'],
  },

  // 7. Eid al-Fitr
  'eid-fitr': {
    id: 'eid-fitr',
    name: 'Eid al-Fitr',
    shortLabel: 'Eid Mubarak',
    bannerText: 'Eid Mubarak from Vara — wishing you peace, abundance, and celebration.',
    badgeEmoji: '🌙',
    accentColor: '#D4AF37',
    secondaryColor: '#14B8A6',
    glowColor: 'rgba(212, 175, 55, 0.55)',
    bannerBg: 'linear-gradient(90deg, #042F2E 0%, #0F766E 50%, #042F2E 100%)',
    bannerTextColor: '#FEF3C7',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(4, 47, 46, 0.34) 0%, rgba(212, 175, 55, 0.14) 48%, transparent 80%)',
    frostedBlur: true,
    effect: 'crescent-stars',
    particleColors: ['#FDE68A', '#D4AF37', '#FFFFFF', '#5EEAD4'],
  },

  // 8. Good Friday
  'good-friday': {
    id: 'good-friday',
    name: 'Good Friday',
    shortLabel: 'Good Friday',
    bannerText: 'Wishing you a peaceful and reflective Good Friday.',
    badgeEmoji: '✨',
    accentColor: '#C084FC',
    secondaryColor: '#E2E8F0',
    glowColor: 'rgba(192, 132, 252, 0.45)',
    bannerBg: 'linear-gradient(90deg, #2E1065 0%, #4C1D95 50%, #2E1065 100%)',
    bannerTextColor: '#F3E8FF',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(46, 16, 101, 0.34) 0%, rgba(192, 132, 252, 0.12) 48%, transparent 78%)',
    frostedBlur: true,
    effect: 'light-beams',
    particleColors: ['#E9D5FF', '#E2E8F0', '#FDE68A', '#C084FC'],
  },

  // 9. Easter Monday
  'easter-monday': {
    id: 'easter-monday',
    name: 'Easter Monday',
    shortLabel: 'Easter Monday',
    bannerText: 'Happy Easter Monday — bright beginnings and joyful moments.',
    badgeEmoji: '🌼',
    accentColor: '#38BDF8',
    secondaryColor: '#FDE047',
    glowColor: 'rgba(56, 189, 248, 0.5)',
    bannerBg: 'linear-gradient(90deg, #3730A3 0%, #4F46E5 45%, #0284C7 100%)',
    bannerTextColor: '#FEF9C3',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(79, 70, 229, 0.24) 0%, rgba(56, 189, 248, 0.14) 48%, transparent 78%)',
    frostedBlur: false,
    effect: 'bloom-sparkles',
    particleColors: ['#FDE047', '#38BDF8', '#C4B5FD', '#FFFFFF', '#F9A8D4'],
  },

  // 10. Eid al-Adha / Eid el-Kabir
  'eid-adha': {
    id: 'eid-adha',
    name: 'Eid al-Adha',
    shortLabel: 'Eid el-Kabir',
    bannerText: 'Eid al-Adha Mubarak — celebrating generosity, gratitude, and family.',
    badgeEmoji: '🏮',
    accentColor: '#FCD34D',
    secondaryColor: '#B45309',
    glowColor: 'rgba(252, 211, 77, 0.52)',
    bannerBg: 'linear-gradient(90deg, #064E3B 0%, #92400E 52%, #064E3B 100%)',
    bannerTextColor: '#FEF3C7',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(6, 78, 59, 0.34) 0%, rgba(180, 83, 9, 0.16) 46%, transparent 78%)',
    frostedBlur: true,
    effect: 'lanterns',
    particleColors: ['#FCD34D', '#F59E0B', '#FEF3C7', '#6EE7B7'],
  },

  // 11. Eid al-Mawlid
  'eid-mawlid': {
    id: 'eid-mawlid',
    name: 'Eid al-Mawlid',
    shortLabel: 'Eid al-Mawlid',
    bannerText: 'Eid al-Mawlid Mubarak — wishing light, harmony, and blessings.',
    badgeEmoji: '🌟',
    accentColor: '#FDE047',
    secondaryColor: '#059669',
    glowColor: 'rgba(253, 224, 71, 0.52)',
    bannerBg: 'linear-gradient(90deg, #0F172A 0%, #059669 50%, #0F172A 100%)',
    bannerTextColor: '#FEF9C3',
    backdropTint: 'radial-gradient(ellipse at 50% 0%, rgba(15, 23, 42, 0.34) 0%, rgba(5, 150, 105, 0.16) 48%, transparent 78%)',
    frostedBlur: true,
    effect: 'geometric-stars',
    particleColors: ['#FDE047', '#FFFFFF', '#34D399', '#FBBF24'],
  },
};

export const ALL_HOLIDAY_IDS = Object.keys(HOLIDAY_THEMES) as HolidayId[];

const HOLIDAY_ALIASES: Record<string, HolidayId> = {
  newyear: 'newyear',
  'new-year': 'newyear',
  new_year: 'newyear',
  workers: 'workers',
  'workers-day': 'workers',
  workersday: 'workers',
  mayday: 'workers',
  democracy: 'democracy',
  'democracy-day': 'democracy',
  june12: 'democracy',
  independence: 'independence',
  'independence-day': 'independence',
  nigeria: 'independence',
  oct1: 'independence',
  christmas: 'christmas',
  xmas: 'christmas',
  boxing: 'boxing',
  'boxing-day': 'boxing',
  'eid-fitr': 'eid-fitr',
  eid_fitr: 'eid-fitr',
  eid: 'eid-fitr',
  'good-friday': 'good-friday',
  good_friday: 'good-friday',
  goodfriday: 'good-friday',
  'easter-monday': 'easter-monday',
  easter_monday: 'easter-monday',
  easter: 'easter-monday',
  'eid-adha': 'eid-adha',
  eid_adha: 'eid-adha',
  kabir: 'eid-adha',
  'eid-mawlid': 'eid-mawlid',
  eid_mawlid: 'eid-mawlid',
  mawlid: 'eid-mawlid',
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
 * Returns the active Nigerian holiday theme based on `?holiday=<id>` override
 * or the current local date. Returns `null` for the default Vara theme.
 */
export function getActiveHolidayTheme(
  date: Date = new Date(),
  searchQuery?: string
): HolidayTheme | null {
  // 1. URL query override (?holiday=christmas|boxing|newyear|workers|democracy|independence|eid-fitr|good-friday|easter-monday|eid-adha|eid-mawlid|none)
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

  // 2. Fixed annual Nigerian public holiday windows
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Christmas Day: Dec 1 – Dec 25
  if (month === 12 && day >= 1 && day <= 25) {
    return HOLIDAY_THEMES.christmas;
  }

  // Boxing Day: Dec 26
  if (month === 12 && day === 26) {
    return HOLIDAY_THEMES.boxing;
  }

  // New Year's Day: Dec 31 – Jan 2
  if ((month === 12 && day === 31) || (month === 1 && day >= 1 && day <= 2)) {
    return HOLIDAY_THEMES.newyear;
  }

  // Workers' Day: Apr 30 – May 2 (centered on May 1)
  if ((month === 4 && day === 30) || (month === 5 && day >= 1 && day <= 2)) {
    return HOLIDAY_THEMES.workers;
  }

  // Democracy Day: Jun 11 – Jun 13 (centered on Jun 12)
  if (month === 6 && day >= 11 && day <= 13) {
    return HOLIDAY_THEMES.democracy;
  }

  // Independence Day: Oct 1 – Oct 2
  if (month === 10 && day >= 1 && day <= 2) {
    return HOLIDAY_THEMES.independence;
  }

  // 3. Floating Nigerian public holidays (explicit YYYY-MM-DD arrays)
  const isoDate = toIsoDate(date);
  for (const id of Object.keys(FLOATING_HOLIDAY_DATES) as HolidayId[]) {
    if (isInFloatingRanges(id, isoDate)) {
      return HOLIDAY_THEMES[id];
    }
  }

  return null;
}

const HOLIDAY_PREF_EVENT = 'vara-holiday-pref-change';

export function getHolidayOffStorageKey(holidayId: string): string {
  return `vara_holiday_off_${holidayId}`;
}

export function getHolidayDismissStorageKey(holidayId: string): string {
  return `vara_holiday_dismissed_${holidayId}`;
}

function notifyHolidayPrefChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HOLIDAY_PREF_EVENT));
  }
}

export function areHolidayDecorationsDisabled(holidayId: string | null | undefined): boolean {
  if (!holidayId || typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(getHolidayOffStorageKey(holidayId)) === '1';
  } catch {
    return false;
  }
}

export function disableHolidayDecorations(holidayId: string): void {
  if (!holidayId || typeof window === 'undefined') return;
  try {
    localStorage.setItem(getHolidayOffStorageKey(holidayId), '1');
  } catch {
    // Ignore storage quota or private browsing errors
  }
  notifyHolidayPrefChange();
}

export function restoreHolidayDecorations(holidayId: string): void {
  if (!holidayId || typeof window === 'undefined') return;
  try {
    localStorage.removeItem(getHolidayOffStorageKey(holidayId));
    sessionStorage.removeItem(getHolidayDismissStorageKey(holidayId));
  } catch {
    // Ignore storage errors in private browsing
  }
  notifyHolidayPrefChange();
}

export { HOLIDAY_PREF_EVENT };

