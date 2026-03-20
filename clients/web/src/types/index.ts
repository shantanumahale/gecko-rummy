// --- Enums ---

export type MarketStatus = 'draft' | 'active' | 'closed' | 'resolving' | 'disputed' | 'settled' | 'voided';

export type MarketCategory =
  | 'politics'
  | 'sports'
  | 'economics'
  | 'crypto'
  | 'climate'
  | 'tech'
  | 'culture'
  | 'science'
  | 'geopolitics'
  | 'companies';

export type MarketType = 'binary' | 'multi_outcome' | 'ranged' | 'conditional' | 'combo';

export type SettledOutcome = 'yes' | 'no' | 'voided';

export type OrderSide = 'buy' | 'sell';

export type OrderType = 'limit' | 'market';

export type OrderStatus = 'open' | 'partially_filled' | 'filled' | 'cancelled' | 'expired';

export type UserTier = 'free' | 'pro' | 'whale';

export type UserRole = 'user' | 'moderator' | 'admin';

// --- Core Models ---

export interface User {
  id: string;
  username: string;
  display_name: string;
  email: string;
  avatar_url?: string;
  role: UserRole;
  tier: UserTier;
  reputation_score: number;
  created_at: string;
}

export interface Event {
  id: string;
  slug: string;
  title: string;
  description?: string;
  category: MarketCategory;
  image_url?: string;
  created_at: string;
  updated_at: string;
  markets?: Market[];
}

export interface Market {
  id: string;
  event_id?: string;
  slug: string;
  question: string;
  description?: string;
  category: MarketCategory;
  market_type: MarketType;
  status: MarketStatus;
  resolution_source?: string;
  resolution_data?: unknown;
  open_time?: string;
  close_time?: string;
  resolution_time?: string;
  settled_time?: string;
  settled_outcome?: SettledOutcome;
  yes_price: number;
  no_price: number;
  volume: number;
  open_interest: number;
  liquidity_score: number;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  market_id: string;
  side: OrderSide;
  outcome: 'yes' | 'no';
  order_type: OrderType;
  price: number;
  quantity: number;
  filled_quantity: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface Trade {
  id: string;
  market_id: string;
  buyer_id: string;
  seller_id: string;
  buyer_order_id: string;
  seller_order_id: string;
  outcome: 'yes' | 'no';
  price: number;
  quantity: number;
  created_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  available_balance: number;
  reserved_balance: number;
  total_balance: number;
  lifetime_earned: number;
  lifetime_traded: number;
  trades_today: number;
  trades_remaining: number;
  can_trade: boolean;
  bankruptcy_eligible: boolean;
  updated_at: string;
}

export interface Transaction {
  id: string;
  wallet_id: string;
  type: string;
  amount: number;
  balance_after: number;
  reference_id?: string;
  reference_type?: string;
  description?: string;
  created_at: string;
}

export interface Position {
  id: string;
  user_id: string;
  market_id: string;
  outcome: 'yes' | 'no';
  quantity: number;
  avg_price: number;
  current_value: number;
  unrealized_pnl: number;
  market?: Market;
}

export interface PriceHistory {
  market_id: string;
  bucket: string;
  open_price: number;
  high_price: number;
  low_price: number;
  close_price: number;
  volume: number;
  trade_count: number;
}

// --- Auth ---

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  display_name: string;
}

// --- API Responses ---

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
}
