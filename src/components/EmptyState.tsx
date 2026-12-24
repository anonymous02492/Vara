import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  dark?: boolean;
  children?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  dark = false,
  children,
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-xl px-5 py-12 text-center border-[1.5px] ${
        dark
          ? 'bg-[#141414] border-white/15 text-[#F7F5F0]'
          : 'bg-white border-[#0D0D0D] shadow-[4px_4px_0px_#0D0D0D] text-[#0D0D0D]'
      }`}
    >
      <div
        className={`inline-flex items-center justify-center w-12 h-12 rounded-xl border-[1.5px] mb-4 ${
          dark
            ? 'bg-[#C8FF00]/15 border-[#C8FF00]/40 text-[#C8FF00]'
            : 'bg-[#C8FF00] border-[#0D0D0D] text-[#0D0D0D]'
        }`}
      >
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base sm:text-lg font-extrabold tracking-tight">{title}</h3>
      <p
        className={`mt-1.5 text-sm max-w-md mx-auto leading-relaxed ${
          dark ? 'text-[#A3A3A3]' : 'text-[#525252]'
        }`}
      >
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="vara-btn-accent mt-6 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-extrabold rounded-lg"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="vara-btn-accent mt-6 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-extrabold rounded-lg cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
      {children}
    </div>
  );
}
