import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  getHolidayDismissStorageKey,
  type HolidayTheme,
} from '../utils/holidayTheme';

interface HolidayBannerProps {
  theme: HolidayTheme | null;
  onTurnOff?: () => void;
}

export function HolidayBanner({ theme, onTurnOff }: HolidayBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!theme) {
      setDismissed(false);
      return;
    }
    try {
      setDismissed(sessionStorage.getItem(getHolidayDismissStorageKey(theme.id)) === '1');
    } catch {
      setDismissed(false);
    }
  }, [theme]);

  if (!theme || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(getHolidayDismissStorageKey(theme.id), '1');
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        background: theme.bannerBg,
        color: theme.bannerTextColor,
        borderBottomColor: theme.accentColor,
        boxShadow: `0 4px 20px ${theme.glowColor}`,
      }}
      className="vara-holiday-banner relative z-50 w-full border-b-2 overflow-hidden px-4 py-2"
    >
      {/* Synchronized 3-second glitter shimmer sweep */}
      <span aria-hidden="true" className="vara-glitter-sweep pointer-events-none" />

      <div className="relative max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pr-7 text-xs sm:text-[13px] font-extrabold tracking-tight min-h-[24px]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="vara-glitter-pulse text-sm sm:text-base leading-none shrink-0"
          >
            {theme.badgeEmoji}
          </span>
          <span
            style={{
              backgroundColor: theme.accentColor,
              color: theme.id === 'independence' ? '#FFFFFF' : '#0A0A0A',
            }}
            className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0"
          >
            {theme.name}
          </span>
          <span className="truncate max-w-[210px] sm:max-w-none sm:overflow-visible sm:whitespace-normal text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
            {theme.bannerText}
          </span>
        </div>

        {onTurnOff && (
          <button
            type="button"
            onClick={onTurnOff}
            title="Turn off holiday mode"
            style={{ borderColor: theme.bannerTextColor }}
            className="inline-flex items-center px-2 py-0.5 rounded-md border border-current/45 bg-black/20 hover:bg-black/35 text-[10px] sm:text-[11px] font-bold tracking-tight transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Standard view
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={`Dismiss ${theme.name} banner`}
          style={{ color: theme.bannerTextColor }}
          className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 p-1 rounded-md opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <X className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
