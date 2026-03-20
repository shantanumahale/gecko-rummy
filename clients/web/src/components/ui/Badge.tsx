import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import type { MarketCategory, MarketStatus, UserTier } from '@/types';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-slate-700 text-slate-300',
  success: 'bg-green-500/15 text-green-400 border-green-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  danger: 'bg-red-500/15 text-red-400 border-red-500/30',
  info: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  purple: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
};

function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border border-transparent',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

const categoryVariant: Record<MarketCategory, BadgeVariant> = {
  politics: 'info',
  sports: 'success',
  economics: 'warning',
  crypto: 'purple',
  climate: 'success',
  tech: 'info',
  culture: 'purple',
  science: 'info',
  geopolitics: 'danger',
  companies: 'warning',
};

function CategoryBadge({ category }: { category: MarketCategory }) {
  return (
    <Badge variant={categoryVariant[category]}>
      {category.charAt(0).toUpperCase() + category.slice(1)}
    </Badge>
  );
}

const statusVariant: Record<MarketStatus, BadgeVariant> = {
  draft: 'default',
  active: 'success',
  closed: 'warning',
  resolving: 'info',
  disputed: 'danger',
  settled: 'default',
  voided: 'danger',
};

function StatusBadge({ status }: { status: MarketStatus }) {
  return (
    <Badge variant={statusVariant[status]}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

const tierStyles: Record<UserTier, string> = {
  free: 'bg-slate-700 text-slate-300',
  pro: 'bg-brand-secondary/20 text-purple-300 border-purple-500/30',
  whale: 'bg-scales-gold/20 text-amber-300 border-amber-500/30',
};

function TierBadge({ tier }: { tier: UserTier }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold border border-transparent',
        tierStyles[tier]
      )}
    >
      {tier.toUpperCase()}
    </span>
  );
}

export { Badge, CategoryBadge, StatusBadge, TierBadge };
