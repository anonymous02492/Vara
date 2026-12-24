import { ShieldCheck } from 'lucide-react';

interface VerifiedStoreBadgeProps {
  compact?: boolean;
  className?: string;
}

export function VerifiedStoreBadge({ compact = false, className = '' }: VerifiedStoreBadgeProps) {
  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 rounded shrink-0 ${className}`}
        title="Verified Store"
        aria-label="Verified Store"
      >
        <ShieldCheck className="w-3 h-3 stroke-[2.5] text-emerald-600 shrink-0" />
        <span>Verified</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-900 bg-emerald-100 border border-emerald-400 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap ${className}`}
      title="Verified Store"
    >
      <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5] text-emerald-700 shrink-0" />
      <span>Verified Store</span>
    </span>
  );
}
