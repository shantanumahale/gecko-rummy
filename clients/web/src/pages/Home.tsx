import { TrendingUp, Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MarketCard } from '@/components/market/MarketCard';
import type { Market } from '@/types';

// Placeholder data until API is connected
const TRENDING_MARKETS: Market[] = [
  {
    id: '1',
    slug: 'will-ai-pass-turing-test-2026',
    question: 'Will an AI system pass the Turing Test by end of 2026?',
    category: 'tech',
    market_type: 'binary',
    status: 'active',
    yes_price: 72,
    no_price: 28,
    volume: 254000,
    open_interest: 1830,
    liquidity_score: 0.92,
    close_time: '2026-12-31T23:59:59Z',
    created_at: '2026-01-15T00:00:00Z',
    updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '2',
    slug: 'fed-rate-cut-june-2026',
    question: 'Will the Fed cut rates in June 2026?',
    category: 'economics',
    market_type: 'binary',
    status: 'active',
    yes_price: 58,
    no_price: 42,
    volume: 189000,
    open_interest: 1240,
    liquidity_score: 0.87,
    close_time: '2026-06-30T23:59:59Z',
    created_at: '2026-02-01T00:00:00Z',
    updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '3',
    slug: 'spacex-starship-orbital-q2-2026',
    question: 'Will SpaceX achieve full Starship orbital flight by Q2 2026?',
    category: 'science',
    market_type: 'binary',
    status: 'active',
    yes_price: 45,
    no_price: 55,
    volume: 312000,
    open_interest: 2100,
    liquidity_score: 0.95,
    close_time: '2026-06-30T23:59:59Z',
    created_at: '2026-01-10T00:00:00Z',
    updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '4',
    slug: 'bitcoin-above-150k-2026',
    question: 'Will Bitcoin be above $150K by end of 2026?',
    category: 'crypto',
    market_type: 'binary',
    status: 'active',
    yes_price: 33,
    no_price: 67,
    volume: 520000,
    open_interest: 3400,
    liquidity_score: 0.98,
    close_time: '2026-12-31T23:59:59Z',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-03-20T00:00:00Z',
  },
];

export function HomePage() {
  return (
    <div className="space-y-6">
      {/* AI Briefing Card */}
      <Card className="bg-gradient-to-br from-brand-secondary/10 via-surface-card to-brand-primary/5 border-brand-secondary/20">
        <CardBody className="py-6">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-secondary/20">
              <Sparkles size={20} className="text-brand-secondary" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-white mb-1">Your Daily Briefing</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Markets are moving today. The Fed rate cut market jumped 4 points overnight on new jobs data.
                Tech markets are seeing high volume with the upcoming AI summit. Your portfolio is up 12% this week.
              </p>
              <Button variant="ghost" size="sm" className="mt-3 text-brand-secondary border-brand-secondary/30 hover:bg-brand-secondary/10">
                Read Full Briefing
                <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Trending Markets */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <TrendingUp size={20} className="text-brand-primary" />
            Trending Markets
          </h2>
          <Link to="/explore" className="text-sm text-slate-400 hover:text-brand-primary transition-colors flex items-center gap-1">
            View All <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TRENDING_MARKETS.map((market) => (
            <MarketCard key={market.id} market={market} />
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Markets', value: '247', sub: '+12 today' },
          { label: 'Total Volume', value: '2.4M SC', sub: '+8.3% 24h' },
          { label: 'Active Traders', value: '1,842', sub: '+156 this week' },
          { label: 'Markets Resolved', value: '89', sub: 'This month' },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardBody className="text-center py-5">
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-sm font-medium text-slate-400 mt-0.5">{stat.label}</p>
              <p className="text-xs text-brand-primary mt-1">{stat.sub}</p>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
