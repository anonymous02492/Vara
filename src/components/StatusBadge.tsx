import {
  CheckCircle2,
  Clock,
  PackageCheck,
  ShieldCheck,
  ShieldAlert,
  Store,
  XCircle,
} from 'lucide-react';
import type { OrderStatus, PaymentStatus } from '../types';

type BadgeVariant =
  | OrderStatus
  | PaymentStatus
  | 'open'
  | 'closed'
  | 'approved'
  | 'unapproved'
  | 'verified';

interface StatusBadgeProps {
  status: BadgeVariant;
  className?: string;
}

const CONFIG: Record<
  BadgeVariant,
  { label: string; classes: string; icon: typeof CheckCircle2 }
> = {
  pending: {
    label: 'Pending',
    classes: 'bg-[#FFF3CD] text-[#0D0D0D] border-[#0D0D0D]',
    icon: Clock,
  },
  ready: {
    label: 'Ready',
    classes: 'bg-[#E0F2FE] text-[#0D0D0D] border-[#0D0D0D]',
    icon: PackageCheck,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-[#FFE4E6] text-[#9F1239] border-[#9F1239]',
    icon: XCircle,
  },
  paid_simulated: {
    label: 'Paid (Simulated)',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: CheckCircle2,
  },
  open: {
    label: 'Open',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: Store,
  },
  closed: {
    label: 'Closed',
    classes: 'bg-[#F7F5F0] text-[#0D0D0D] border-[#0D0D0D]',
    icon: Clock,
  },
  approved: {
    label: 'Verified',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: ShieldCheck,
  },
  unapproved: {
    label: 'Suspended',
    classes: 'bg-[#FFE4E6] text-[#9F1239] border-[#9F1239]',
    icon: ShieldAlert,
  },
  verified: {
    label: 'Verified',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: ShieldCheck,
  },
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const meta = CONFIG[status] || CONFIG.pending;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold border-[1.5px] rounded-md whitespace-nowrap shrink-0 tracking-tight ${meta.classes} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0 stroke-[2.2]" />
      <span>{meta.label}</span>
    </span>
  );
}
