import { Link } from 'react-router-dom';
import { TrendingUp, Clock, BarChart3 } from 'lucide-react';
import type { Market } from '@/types';
import { Card, CardBody } from '@/components/ui/Card';
import { CategoryBadge } from '@/components/ui/Badge';
import { ScalesIcon } from '@/components/ui/ScalesIcon';
import { cn } from '@/lib/cn';

interface MarketCardProps {
  market: Market;
}

function formatVolume(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return v.toString();
}

function formatTimeLeft(closeTime?: string): string {
  if (!closeTime) return 'No end date';
  const diff = new Date(closeTime).getTime() - Date.now();
  if (diff <= 0) return 'Closed';
  const days = Math.floor(diff / 86400000);
  if (days > 30) return `${Math.floor(days / 30)}mo left`;
  if (days > 0) return `${days}d left`;
  const hours = Math.floor(diff / 3600000);
  return `${hours}h left`;
}

export function MarketCard({ market }: MarketCardProps) {
  const yesPercent = market.yes_price;
  const noPercent = market.no_price;

  return (
    <Link to={`/market/${market.slug}`}>
      <Card className="card-hover cursor-pointer">
        <CardBody className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 flex-1">
              {market.question}
            </h3>
            <CategoryBadge category={market.category} />
          </div>

          {/* Price bars */}
          <div className="space-y-2">
            {/* YES */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-outcome-yes w-8">YES</span>
              <div className="flex-1 h-7 rounded-md bg-surface-bg overflow-hidden relative">
                <div
                  className="h-full bg-outcome-yes/20 rounded-md transition-all duration-500"
                  style={{ width: `${yesPercent}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-outcome-yes">
                  {yesPercent}c
                </span>
              </div>
            </div>
            {/* NO */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-outcome-no w-8">NO</span>
              <div className="flex-1 h-7 rounded-md bg-surface-bg overflow-hidden relative">
                <div
                  className="h-full bg-outcome-no/20 rounded-md transition-all duration-500"
                  style={{ width: `${noPercent}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-outcome-no">
                  {noPercent}c
                </span>
              </div>
            </div>
          </div>

          {/* Footer stats */}
          <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <ScalesIcon size={12} />
                {formatVolume(market.volume)} vol
              </span>
              <span className="flex items-center gap-1">
                <BarChart3 size={12} />
                {market.open_interest}
              </span>
            </div>
            <span className={cn(
              'flex items-center gap-1',
              market.status === 'active' ? 'text-slate-400' : 'text-slate-600'
            )}>
              {market.status === 'active' ? <TrendingUp size={12} /> : <Clock size={12} />}
              {formatTimeLeft(market.close_time)}
            </span>
          </div>
        </CardBody>
      </Card>
    </Link>
  );
}
