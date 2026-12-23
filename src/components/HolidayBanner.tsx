import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { HolidayTheme } from '../utils/holidayTheme';

interface HolidayBannerProps {
  theme: HolidayTheme | null;
}

function getDismissKey(id: string): string {
  return `vara_holiday_dismissed_${id}`;
}

export function HolidayBanner({ theme }: HolidayBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!theme) {
      setDismissed(false);
      return;
    }
    try {
      setDismissed(sessionStorage.getItem(getDismissKey(theme.id)) === '1');
    } catch {
      setDismissed(false);
    }
  }, [theme]);

  if (!theme || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(getDismissKey(theme.id), '1');
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        backgroundColor: theme.bannerBg,
        color: theme.bannerTextColor,
        borderBottomColor: theme.accentColor,
      }}
      className="relative z-40 w-full border-b-2 px-4 py-1.5"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 pr-7 text-xs font-bold tracking-tight min-h-[24px]">
        <span aria-hidden="true" className="text-sm leading-none shrink-0">
          {theme.badgeEmoji}
        </span>
        <span className="truncate sm:overflow-visible sm:whitespace-normal text-center">
          {theme.bannerText}
        </span>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={`Dismiss ${theme.name} banner`}
          style={{ color: theme.bannerTextColor }}
          className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 p-1 rounded-md opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <X className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
