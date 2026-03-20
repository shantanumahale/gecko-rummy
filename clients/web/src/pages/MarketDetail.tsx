import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, BarChart3, Users, ExternalLink, MessageSquare, Newspaper as NewsIcon } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CategoryBadge, StatusBadge } from '@/components/ui/Badge';
import { ScalesBalance, ScalesIcon } from '@/components/ui/ScalesIcon';
import { cn } from '@/lib/cn';

const TABS = ['Chart', 'Order Book', 'News', 'Comments'] as const;
type Tab = typeof TABS[number];

export function MarketDetailPage() {
  const { slug } = useParams();
  const [activeTab, setActiveTab] = useState<Tab>('Chart');
  const [tradeOutcome, setTradeOutcome] = useState<'yes' | 'no'>('yes');
  const [tradeAmount, setTradeAmount] = useState('');

  // Placeholder market data
  const market = {
    id: '1',
    slug: slug || '',
    question: 'Will an AI system pass the Turing Test by end of 2026?',
    description: 'Resolves YES if a credible, peer-reviewed study demonstrates an AI system that passes the Turing Test under standard conditions by December 31, 2026.',
    category: 'tech' as const,
    market_type: 'binary' as const,
    status: 'active' as const,
    resolution_source: 'Peer-reviewed academic publications',
    yes_price: 72,
    no_price: 28,
    volume: 254000,
    open_interest: 1830,
    liquidity_score: 0.92,
    close_time: '2026-12-31T23:59:59Z',
    created_at: '2026-01-15T00:00:00Z',
    updated_at: '2026-03-20T00:00:00Z',
  };

  const selectedPrice = tradeOutcome === 'yes' ? market.yes_price : market.no_price;
  const shares = tradeAmount ? Math.floor((parseFloat(tradeAmount) * 100) / selectedPrice) : 0;
  const potentialPayout = shares * 100;

  return (
    <div className="space-y-6">
      {/* Back nav */}
      <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
        <ArrowLeft size={16} />
        Back to Markets
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Market header */}
          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <CategoryBadge category={market.category} />
                    <StatusBadge status={market.status} />
                  </div>
                  <h1 className="text-xl font-bold text-white leading-snug">{market.question}</h1>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">{market.description}</p>
                </div>
              </div>

              {/* Price display */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-outcome-yes/10 border border-outcome-yes/20 p-4 text-center">
                  <p className="text-xs font-medium text-outcome-yes/70 mb-1">YES</p>
                  <p className="text-3xl font-bold text-outcome-yes">{market.yes_price}c</p>
                </div>
                <div className="rounded-lg bg-outcome-no/10 border border-outcome-no/20 p-4 text-center">
                  <p className="text-xs font-medium text-outcome-no/70 mb-1">NO</p>
                  <p className="text-3xl font-bold text-outcome-no">{market.no_price}c</p>
                </div>
              </div>

              {/* Stats row */}
              <div className="flex items-center gap-6 text-sm text-slate-400">
                <span className="flex items-center gap-1.5">
                  <ScalesIcon size={14} />
                  {(market.volume / 1000).toFixed(0)}K volume
                </span>
                <span className="flex items-center gap-1.5">
                  <BarChart3 size={14} />
                  {market.open_interest} open interest
                </span>
                <span className="flex items-center gap-1.5">
                  <Users size={14} />
                  342 traders
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={14} />
                  Closes Dec 31, 2026
                </span>
              </div>
            </CardBody>
          </Card>

          {/* Tabs */}
          <Card>
            <div className="flex border-b border-surface-border">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px',
                    activeTab === tab
                      ? 'text-brand-primary border-brand-primary'
                      : 'text-slate-500 border-transparent hover:text-slate-300'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
            <CardBody className="min-h-[300px]">
              {activeTab === 'Chart' && (
                <div className="flex items-center justify-center h-[280px] rounded-lg border border-dashed border-surface-border">
                  <div className="text-center text-slate-500">
                    <BarChart3 size={40} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">Price Chart</p>
                    <p className="text-xs mt-1">Interactive chart with candlestick and line views</p>
                  </div>
                </div>
              )}
              {activeTab === 'Order Book' && (
                <div className="flex items-center justify-center h-[280px] rounded-lg border border-dashed border-surface-border">
                  <div className="text-center text-slate-500">
                    <BarChart3 size={40} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">Order Book</p>
                    <p className="text-xs mt-1">Live bid/ask depth visualization</p>
                  </div>
                </div>
              )}
              {activeTab === 'News' && (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-surface-hover transition-colors">
                      <NewsIcon size={16} className="text-slate-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm text-slate-200 font-medium">Related news article placeholder #{i}</p>
                        <p className="text-xs text-slate-500 mt-0.5">2 hours ago</p>
                      </div>
                      <ExternalLink size={14} className="text-slate-600 shrink-0 ml-auto" />
                    </div>
                  ))}
                </div>
              )}
              {activeTab === 'Comments' && (
                <div className="flex items-center justify-center h-[280px] rounded-lg border border-dashed border-surface-border">
                  <div className="text-center text-slate-500">
                    <MessageSquare size={40} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium">Discussion Thread</p>
                    <p className="text-xs mt-1">Sign in to join the discussion</p>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Resolution info */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-white">Resolution Criteria</h3>
            </CardHeader>
            <CardBody>
              <p className="text-sm text-slate-400">{market.description}</p>
              {market.resolution_source && (
                <p className="text-xs text-slate-500 mt-3">
                  Source: <span className="text-slate-300">{market.resolution_source}</span>
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Trade panel */}
        <div className="space-y-4">
          <Card className="sticky top-20">
            <CardHeader>
              <h3 className="text-sm font-semibold text-white">Trade</h3>
            </CardHeader>
            <CardBody className="space-y-4">
              {/* Outcome selector */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setTradeOutcome('yes')}
                  className={cn(
                    'py-3 rounded-lg text-sm font-bold transition-all',
                    tradeOutcome === 'yes'
                      ? 'bg-outcome-yes text-slate-900 shadow-lg shadow-green-500/20'
                      : 'bg-surface-bg text-slate-400 border border-surface-border hover:border-outcome-yes/50'
                  )}
                >
                  YES {market.yes_price}c
                </button>
                <button
                  onClick={() => setTradeOutcome('no')}
                  className={cn(
                    'py-3 rounded-lg text-sm font-bold transition-all',
                    tradeOutcome === 'no'
                      ? 'bg-outcome-no text-white shadow-lg shadow-red-500/20'
                      : 'bg-surface-bg text-slate-400 border border-surface-border hover:border-outcome-no/50'
                  )}
                >
                  NO {market.no_price}c
                </button>
              </div>

              {/* Amount input */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Amount (SC)</label>
                <div className="relative">
                  <ScalesIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    value={tradeAmount}
                    onChange={(e) => setTradeAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-surface-border bg-surface-bg py-2.5 pl-9 pr-4 text-sm text-white placeholder-slate-600 outline-none focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/30 font-mono"
                  />
                </div>
                {/* Quick amounts */}
                <div className="flex gap-2 mt-2">
                  {[10, 50, 100, 500].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setTradeAmount(amt.toString())}
                      className="flex-1 py-1 rounded text-xs font-medium text-slate-500 bg-surface-bg hover:bg-surface-hover hover:text-slate-300 transition-colors"
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trade summary */}
              {tradeAmount && parseFloat(tradeAmount) > 0 && (
                <div className="rounded-lg bg-surface-bg p-3 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Price per share</span>
                    <span className="text-white font-mono">{selectedPrice}c</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated shares</span>
                    <span className="text-white font-mono">{shares}</span>
                  </div>
                  <div className="flex justify-between text-slate-400 pt-1.5 border-t border-surface-border">
                    <span>Potential payout</span>
                    <ScalesBalance amount={potentialPayout} className="text-xs" />
                  </div>
                </div>
              )}

              <Button
                variant={tradeOutcome === 'yes' ? 'primary' : 'danger'}
                size="lg"
                className="w-full"
                disabled={!tradeAmount || parseFloat(tradeAmount) <= 0}
              >
                Buy {tradeOutcome.toUpperCase()} Shares
              </Button>

              <p className="text-[10px] text-slate-600 text-center">
                Trades are final. All currency is virtual (Scales).
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
