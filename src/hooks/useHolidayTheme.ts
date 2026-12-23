import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  areHolidayDecorationsDisabled,
  disableHolidayDecorations,
  getActiveHolidayTheme,
  HOLIDAY_PREF_EVENT,
  restoreHolidayDecorations,
  type HolidayTheme,
} from '../utils/holidayTheme';

export interface UseHolidayThemeResult {
  /** The holiday matched by today's date or ?holiday=<id> override (ignores opt-out) */
  detectedHoliday: HolidayTheme | null;
  /** The rendered holiday theme (null if no holiday or user disabled decorations) */
  holidayTheme: HolidayTheme | null;
  /** True when the user opted out of decorations for the current holiday */
  decorationsDisabled: boolean;
  disableDecorations: () => void;
  restoreDecorations: () => void;
}

export function useHolidayTheme(searchQuery?: string): UseHolidayThemeResult {
  const detectedHoliday = useMemo(
    () => getActiveHolidayTheme(new Date(), searchQuery),
    [searchQuery]
  );

  const [decorationsDisabled, setDecorationsDisabled] = useState<boolean>(() =>
    detectedHoliday ? areHolidayDecorationsDisabled(detectedHoliday.id) : false
  );

  useEffect(() => {
    setDecorationsDisabled(
      detectedHoliday ? areHolidayDecorationsDisabled(detectedHoliday.id) : false
    );
  }, [detectedHoliday]);

  useEffect(() => {
    if (!detectedHoliday) return;
    const sync = () => {
      setDecorationsDisabled(areHolidayDecorationsDisabled(detectedHoliday.id));
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith('vara_holiday_off_')) {
        sync();
      }
    };
    window.addEventListener(HOLIDAY_PREF_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HOLIDAY_PREF_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, [detectedHoliday]);

  const disableDecorations = useCallback(() => {
    if (!detectedHoliday) return;
    disableHolidayDecorations(detectedHoliday.id);
    setDecorationsDisabled(true);
  }, [detectedHoliday]);

  const restoreDecorations = useCallback(() => {
    if (!detectedHoliday) return;
    restoreHolidayDecorations(detectedHoliday.id);
    setDecorationsDisabled(false);
  }, [detectedHoliday]);

  return {
    detectedHoliday,
    holidayTheme: detectedHoliday && !decorationsDisabled ? detectedHoliday : null,
    decorationsDisabled,
    disableDecorations,
    restoreDecorations,
  };
}
