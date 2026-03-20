import { cn } from '@/lib/cn';

interface ScalesIconProps {
  className?: string;
  size?: number;
}

export function ScalesIcon({ className, size = 16 }: ScalesIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('text-scales-gold', className)}
    >
      <path
        d="M12 3v18M4 7l4 7c0 1.657-1.343 2-3 2s-3-.343-3-2l4-7zM16 7l4 7c0 1.657-1.343 2-3 2s-3-.343-3-2l4-7zM5 7h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ScalesBalance({ amount, className }: { amount: number; className?: string }) {
  const formatted = amount >= 1000
    ? `${(amount / 100).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })} SC`
    : `${(amount / 100).toFixed(2)} SC`;

  return (
    <span className={cn('inline-flex items-center gap-1 font-mono font-medium text-scales-gold scales-glow', className)}>
      <ScalesIcon size={14} />
      {formatted}
    </span>
  );
}
