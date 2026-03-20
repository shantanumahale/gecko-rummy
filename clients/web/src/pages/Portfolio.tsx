import { Wallet, TrendingUp, History, PieChart } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ScalesBalance, ScalesIcon } from '@/components/ui/ScalesIcon';
import { CategoryBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';

// Placeholder data
const POSITIONS = [
  {
    id: '1', market_question: 'Will an AI pass Turing Test by 2026?', outcome: 'yes' as const,
    quantity: 50, avg_price: 65, current_price: 72, category: 'tech' as const,
  },
  {
    id: '2', market_question: 'Will the Fed cut rates in June?', outcome: 'no' as const,
    quantity: 30, avg_price: 38, current_price: 42, category: 'economics' as const,
  },
  {
    id: '3', market_question: 'Bitcoin above $150K by 2026?', outcome: 'yes' as const,
    quantity: 100, avg_price: 28, current_price: 33, category: 'crypto' as const,
  },
];

const RECENT_TRADES = [
  { id: '1', market: 'AI Turing Test 2026', side: 'buy', outcome: 'yes', price: 72, quantity: 10, time: '2h ago' },
  { id: '2', market: 'Fed Rate Cut June', side: 'sell', outcome: 'no', price: 42, quantity: 5, time: '5h ago' },
  { id: '3', market: 'Bitcoin $150K', side: 'buy', outcome: 'yes', price: 33, quantity: 25, time: '1d ago' },
];

export function PortfolioPage() {
  const totalValue = 15420;
  const totalPnl = 2340;
  const pnlPercent = 17.8;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Portfolio</h1>

      {/* Balance cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-scales-gold/5 to-surface-card border-scales-gold/20">
          <CardBody className="py-5">
            <div className="flex items-center gap-2 text-slate-400 mb-2">
              <Wallet size={16} />
              <span className="text-xs font-medium">Available Balance</span>
            </div>
            <ScalesBalance amount={842500} className="text-xl" />
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-5">
            <div className="flex items-center gap-2 text-slate-400 mb-2">
              <PieChart size={16} />
              <span className="text-xs font-medium">Portfolio Value</span>
            </div>
            <ScalesBalance amount={totalValue * 100} className="text-xl" />
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-5">
            <div className="flex items-center gap-2 text-slate-400 mb-2">
              <TrendingUp size={16} />
              <span className="text-xs font-medium">Total P&L</span>
            </div>
            <p className={cn('text-xl font-bold font-mono', totalPnl >= 0 ? 'text-outcome-yes' : 'text-outcome-no')}>
              {totalPnl >= 0 ? '+' : ''}{(totalPnl).toLocaleString()} SC
              <span className="text-sm ml-1 opacity-70">({pnlPercent >= 0 ? '+' : ''}{pnlPercent}%)</span>
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-5">
            <div className="flex items-center gap-2 text-slate-400 mb-2">
              <History size={16} />
              <span className="text-xs font-medium">Trades Today</span>
            </div>
            <p className="text-xl font-bold text-white">7 <span className="text-sm text-slate-500 font-normal">/ 50</span></p>
          </CardBody>
        </Card>
      </div>

      {/* Positions */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-white">Open Positions</h2>
        </CardHeader>
        <div className="divide-y divide-surface-border">
          {POSITIONS.map((pos) => {
            const pnl = (pos.current_price - pos.avg_price) * pos.quantity;
            const pnlPct = ((pos.current_price - pos.avg_price) / pos.avg_price * 100).toFixed(1);
            return (
              <div key={pos.id} className="px-5 py-4 flex items-center gap-4 hover:bg-surface-hover transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn(
                      'text-xs font-bold px-1.5 py-0.5 rounded',
                      pos.outcome === 'yes' ? 'bg-outcome-yes/15 text-outcome-yes' : 'bg-outcome-no/15 text-outcome-no'
                    )}>
                      {pos.outcome.toUpperCase()}
                    </span>
                    <CategoryBadge category={pos.category} />
                  </div>
                  <p className="text-sm font-medium text-white truncate">{pos.market_question}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono text-white">{pos.quantity} shares @ {pos.avg_price}c</p>
                  <p className={cn('text-xs font-mono mt-0.5', pnl >= 0 ? 'text-outcome-yes' : 'text-outcome-no')}>
                    {pnl >= 0 ? '+' : ''}{pnl} SC ({pnl >= 0 ? '+' : ''}{pnlPct}%)
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Recent trades */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-white">Recent Trades</h2>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-surface-border">
                <th className="text-left px-5 py-3 font-medium">Market</th>
                <th className="text-left px-5 py-3 font-medium">Side</th>
                <th className="text-left px-5 py-3 font-medium">Outcome</th>
                <th className="text-right px-5 py-3 font-medium">Price</th>
                <th className="text-right px-5 py-3 font-medium">Qty</th>
                <th className="text-right px-5 py-3 font-medium">Total</th>
                <th className="text-right px-5 py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {RECENT_TRADES.map((trade) => (
                <tr key={trade.id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-5 py-3 text-white font-medium">{trade.market}</td>
                  <td className="px-5 py-3">
                    <span className={cn(
                      'text-xs font-bold',
                      trade.side === 'buy' ? 'text-outcome-yes' : 'text-outcome-no'
                    )}>
                      {trade.side.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-400">{trade.outcome.toUpperCase()}</td>
                  <td className="px-5 py-3 text-right font-mono text-white">{trade.price}c</td>
                  <td className="px-5 py-3 text-right font-mono text-white">{trade.quantity}</td>
                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1 font-mono text-scales-gold">
                      <ScalesIcon size={12} />
                      {((trade.price * trade.quantity) / 100).toFixed(0)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right text-slate-500">{trade.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
