import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LockKeyhole,
  PackageCheck,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Store,
  Timer,
  XCircle,
} from 'lucide-react';
import type { EscrowStatus, OrderStatus, PaymentStatus, VerificationStatus } from '../types';

type BadgeVariant =
  | OrderStatus
  | PaymentStatus
  | EscrowStatus
  | VerificationStatus
  | 'open'
  | 'closed'
  | 'approved'
  | 'unapproved';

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
  paid_held: {
    label: 'Paid · Escrow Held',
    classes: 'bg-[#E0F2FE] text-[#0D0D0D] border-[#0D0D0D]',
    icon: LockKeyhole,
  },
  ready: {
    label: 'Ready',
    classes: 'bg-[#E0F2FE] text-[#0D0D0D] border-[#0D0D0D]',
    icon: PackageCheck,
  },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    classes: 'bg-[#DBEAFE] text-[#0D0D0D] border-[#0D0D0D]',
    icon: PackageCheck,
  },
  inspection_window: {
    label: '48h Inspection',
    classes: 'bg-[#FEF3C7] text-[#0D0D0D] border-[#0D0D0D]',
    icon: Timer,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: CheckCircle2,
  },
  disputed: {
    label: 'Disputed',
    classes: 'bg-[#FFE4E6] text-[#9F1239] border-[#9F1239]',
    icon: AlertTriangle,
  },
  refunded: {
    label: 'Refunded',
    classes: 'bg-[#F3E8FF] text-[#6B21A8] border-[#6B21A8]',
    icon: RotateCcw,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-[#FFE4E6] text-[#9F1239] border-[#9F1239]',
    icon: XCircle,
  },
  held: {
    label: 'Escrow Held',
    classes: 'bg-[#E0F2FE] text-[#0D0D0D] border-[#0D0D0D]',
    icon: LockKeyhole,
  },
  released: {
    label: 'Funds Released',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: CheckCircle2,
  },
  paid_simulated: {
    label: 'Test Paid',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: CheckCircle2,
  },
  paid_live: {
    label: 'Paid',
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
    label: 'Approved',
    classes: 'bg-[#C8FF00] text-[#0D0D0D] border-[#0D0D0D]',
    icon: ShieldCheck,
  },
  unapproved: {
    label: 'Suspended',
    classes: 'bg-[#FFE4E6] text-[#9F1239] border-[#9F1239]',
    icon: ShieldAlert,
  },
  verified: {
    label: 'Verified Store',
    classes: 'bg-emerald-100 text-emerald-900 border-emerald-700',
    icon: ShieldCheck,
  },
  unverified: {
    label: 'Unverified',
    classes: 'bg-[#F7F5F0] text-[#525252] border-[#0D0D0D]/40',
    icon: ShieldOff,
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
