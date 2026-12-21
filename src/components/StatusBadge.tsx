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
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  ready: {
    label: 'Ready for pickup',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: PackageCheck,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: XCircle,
  },
  paid_simulated: {
    label: 'Paid (Simulated)',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  open: {
    label: 'Open',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: Store,
  },
  closed: {
    label: 'Closed',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock,
  },
  approved: {
    label: 'Approved',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: ShieldCheck,
  },
  unapproved: {
    label: 'Suspended',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: ShieldAlert,
  },
  verified: {
    label: 'Verified',
    classes: 'bg-slate-900 text-white border-slate-900',
    icon: ShieldCheck,
  },
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const meta = CONFIG[status] || CONFIG.pending;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 ${meta.classes} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
