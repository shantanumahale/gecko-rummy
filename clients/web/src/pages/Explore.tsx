import { useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MarketCard } from '@/components/market/MarketCard';
import { cn } from '@/lib/cn';
import type { Market, MarketCategory } from '@/types';

const CATEGORIES: { value: MarketCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'politics', label: 'Politics' },
  { value: 'economics', label: 'Economics' },
  { value: 'tech', label: 'Tech' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'science', label: 'Science' },
  { value: 'sports', label: 'Sports' },
  { value: 'climate', label: 'Climate' },
  { value: 'geopolitics', label: 'Geopolitics' },
  { value: 'culture', label: 'Culture' },
  { value: 'companies', label: 'Companies' },
];

const SORT_OPTIONS = [
  { value: 'volume', label: 'Volume' },
  { value: 'created', label: 'Newest' },
  { value: 'close_time', label: 'Closing Soon' },
];

// Placeholder data
const SAMPLE_MARKETS: Market[] = [
  {
    id: '1', slug: 'will-ai-pass-turing-test-2026', question: 'Will an AI system pass the Turing Test by end of 2026?',
    category: 'tech', market_type: 'binary', status: 'active', yes_price: 72, no_price: 28,
    volume: 254000, open_interest: 1830, liquidity_score: 0.92,
    close_time: '2026-12-31T23:59:59Z', created_at: '2026-01-15T00:00:00Z', updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '2', slug: 'fed-rate-cut-june-2026', question: 'Will the Fed cut rates in June 2026?',
    category: 'economics', market_type: 'binary', status: 'active', yes_price: 58, no_price: 42,
    volume: 189000, open_interest: 1240, liquidity_score: 0.87,
    close_time: '2026-06-30T23:59:59Z', created_at: '2026-02-01T00:00:00Z', updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '3', slug: 'spacex-starship-orbital-q2-2026', question: 'Will SpaceX achieve full Starship orbital flight by Q2 2026?',
    category: 'science', market_type: 'binary', status: 'active', yes_price: 45, no_price: 55,
    volume: 312000, open_interest: 2100, liquidity_score: 0.95,
    close_time: '2026-06-30T23:59:59Z', created_at: '2026-01-10T00:00:00Z', updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '4', slug: 'bitcoin-above-150k-2026', question: 'Will Bitcoin be above $150K by end of 2026?',
    category: 'crypto', market_type: 'binary', status: 'active', yes_price: 33, no_price: 67,
    volume: 520000, open_interest: 3400, liquidity_score: 0.98,
    close_time: '2026-12-31T23:59:59Z', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '5', slug: 'world-cup-2026-winner-brazil', question: 'Will Brazil win the 2026 World Cup?',
    category: 'sports', market_type: 'binary', status: 'active', yes_price: 18, no_price: 82,
    volume: 890000, open_interest: 5200, liquidity_score: 0.99,
    close_time: '2026-07-19T23:59:59Z', created_at: '2025-12-01T00:00:00Z', updated_at: '2026-03-20T00:00:00Z',
  },
  {
    id: '6', slug: 'us-recession-2026', question: 'Will the US enter a recession in 2026?',
    category: 'economics', market_type: 'binary', status: 'active', yes_price: 24, no_price: 76,
    volume: 420000, open_interest: 2800, liquidity_score: 0.94,
    close_time: '2026-12-31T23:59:59Z', created_at: '2026-01-05T00:00:00Z', updated_at: '2026-03-20T00:00:00Z',
  },
];

export function ExplorePage() {
  const [activeCategory, setActiveCategory] = useState<MarketCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState('volume');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMarkets = SAMPLE_MARKETS.filter((m) => {
    if (activeCategory !== 'all' && m.category !== activeCategory) return false;
    if (searchQuery && !m.question.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Explore Markets</h1>
        <p className="text-sm text-slate-400 mt-1">Discover and trade on prediction markets across every category.</p>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Search markets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-surface-border bg-surface-bg py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/30"
          />
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-slate-500" />
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={cn(
                'px-3 py-2 rounded-lg text-xs font-medium transition-colors',
                sortBy === opt.value
                  ? 'bg-brand-primary/10 text-brand-primary'
                  : 'text-slate-400 hover:text-white hover:bg-surface-hover'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.value}
            variant={activeCategory === cat.value ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveCategory(cat.value)}
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {/* Results */}
      {filteredMarkets.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-slate-500 text-sm">No markets found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMarkets.map((market) => (
            <MarketCard key={market.id} market={market} />
          ))}
        </div>
      )}
    </div>
  );
}
