-- Gecko Rummy Database Schema
-- Run with: psql "postgresql://gecko:gecko_dev@localhost:5432/gecko_rummy" -f scripts/init-db.sql

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('user', 'moderator', 'admin', 'market_creator');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE trader_tier AS ENUM ('gecko', 'chameleon', 'komodo', 'dragon');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE market_category AS ENUM (
        'politics', 'sports', 'economics', 'crypto', 'climate',
        'tech', 'culture', 'science', 'geopolitics', 'companies'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE market_type AS ENUM ('binary', 'multi_outcome', 'ranged', 'conditional', 'combo');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE market_status AS ENUM ('draft', 'active', 'closed', 'resolving', 'disputed', 'settled', 'voided');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE settled_outcome AS ENUM ('yes', 'no', 'voided');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_side AS ENUM ('yes', 'no');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_type AS ENUM ('market', 'limit', 'stop', 'stop_limit');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_action AS ENUM ('buy', 'sell');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM ('pending', 'open', 'partially_filled', 'filled', 'cancelled', 'expired', 'rejected');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE time_in_force AS ENUM ('gtc', 'ioc', 'fok');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE transaction_type AS ENUM (
        'signup_bonus', 'referral_bonus', 'daily_bonus', 'streak_bonus',
        'achievement_reward', 'leaderboard_prize', 'tier_bonus',
        'bankruptcy_refill', 'trade_debit', 'trade_credit',
        'settlement_credit', 'settlement_debit', 'refund',
        'market_creation_reward'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE privacy_level AS ENUM ('public', 'stats_only', 'private');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE comment_status AS ENUM ('visible', 'hidden', 'deleted');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE sentiment_label AS ENUM ('positive', 'negative', 'neutral');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE sentiment_direction AS ENUM ('bullish_yes', 'bearish_yes', 'neutral');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE sentiment_trend AS ENUM ('improving', 'stable', 'declining');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE sentiment_period AS ENUM ('1h', '6h', '24h', '7d');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ============================================
-- USERS & AUTH
-- ============================================

CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    display_name    VARCHAR(50) NOT NULL,
    avatar_url      TEXT,
    role            user_role NOT NULL DEFAULT 'user',
    tier            trader_tier NOT NULL DEFAULT 'gecko',
    referral_code   VARCHAR(12) UNIQUE NOT NULL,
    referred_by     UUID REFERENCES users(id),
    mfa_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
    mfa_secret      VARCHAR(255),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(255) NOT NULL,
    device_info     TEXT,
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);

CREATE TABLE IF NOT EXISTS api_keys (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key_hash        VARCHAR(255) NOT NULL,
    name            VARCHAR(100) NOT NULL,
    permissions     JSONB NOT NULL DEFAULT '["read"]',
    last_used_at    TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);

-- ============================================
-- SCALES WALLET
-- ============================================

CREATE TABLE IF NOT EXISTS wallets (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    available_balance   BIGINT NOT NULL DEFAULT 0 CHECK (available_balance >= 0),
    reserved_balance    BIGINT NOT NULL DEFAULT 0 CHECK (reserved_balance >= 0),
    total_balance       BIGINT NOT NULL DEFAULT 0 CHECK (total_balance >= 0),
    lifetime_earned     BIGINT NOT NULL DEFAULT 0,
    lifetime_traded     BIGINT NOT NULL DEFAULT 0,
    trades_today        INTEGER NOT NULL DEFAULT 0,
    trades_today_reset_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_bankruptcy_refill TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT wallet_balance_invariant CHECK (available_balance + reserved_balance = total_balance)
);

CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets(user_id);

CREATE TABLE IF NOT EXISTS transactions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id       UUID NOT NULL REFERENCES wallets(id),
    type            transaction_type NOT NULL,
    amount          BIGINT NOT NULL,
    balance_after   BIGINT NOT NULL,
    reference_id    UUID,
    reference_type  VARCHAR(50),
    description     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_wallet ON transactions(wallet_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference_id) WHERE reference_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS daily_bonus_log (
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date            DATE NOT NULL,
    streak_length   INTEGER NOT NULL DEFAULT 1,
    amount          BIGINT NOT NULL,
    PRIMARY KEY (user_id, date)
);

CREATE TABLE IF NOT EXISTS achievements (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_type    VARCHAR(50) NOT NULL,
    scales_awarded      BIGINT NOT NULL,
    earned_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, achievement_type)
);

CREATE INDEX IF NOT EXISTS idx_achievements_user ON achievements(user_id);

-- ============================================
-- EVENTS & MARKETS
-- ============================================

CREATE TABLE IF NOT EXISTS events (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug            VARCHAR(255) UNIQUE NOT NULL,
    title           TEXT NOT NULL,
    description     TEXT,
    category        market_category NOT NULL,
    image_url       TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);

CREATE TABLE IF NOT EXISTS markets (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id            UUID REFERENCES events(id),
    slug                VARCHAR(255) UNIQUE NOT NULL,
    question            TEXT NOT NULL,
    description         TEXT,
    category            market_category NOT NULL,
    market_type         market_type NOT NULL DEFAULT 'binary',
    status              market_status NOT NULL DEFAULT 'draft',
    resolution_source   TEXT,
    resolution_data     JSONB,
    open_time           TIMESTAMPTZ,
    close_time          TIMESTAMPTZ,
    resolution_time     TIMESTAMPTZ,
    settled_time        TIMESTAMPTZ,
    settled_outcome     settled_outcome,
    yes_price           INTEGER DEFAULT 50 CHECK (yes_price >= 1 AND yes_price <= 99),
    no_price            INTEGER GENERATED ALWAYS AS (100 - yes_price) STORED,
    volume              BIGINT NOT NULL DEFAULT 0,
    open_interest       BIGINT NOT NULL DEFAULT 0,
    liquidity_score     DECIMAL(5,2) NOT NULL DEFAULT 0,
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_markets_slug ON markets(slug);
CREATE INDEX IF NOT EXISTS idx_markets_event ON markets(event_id);
CREATE INDEX IF NOT EXISTS idx_markets_category ON markets(category);
CREATE INDEX IF NOT EXISTS idx_markets_status ON markets(status);
CREATE INDEX IF NOT EXISTS idx_markets_close_time ON markets(close_time) WHERE status = 'active';

-- ============================================
-- ORDERS & TRADES
-- ============================================

CREATE TABLE IF NOT EXISTS orders (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id),
    market_id           UUID NOT NULL REFERENCES markets(id),
    side                order_side NOT NULL,
    type                order_type NOT NULL,
    action              order_action NOT NULL,
    price               INTEGER CHECK (price >= 1 AND price <= 99),
    stop_price          INTEGER CHECK (stop_price >= 1 AND stop_price <= 99),
    quantity            INTEGER NOT NULL CHECK (quantity > 0),
    filled_quantity     INTEGER NOT NULL DEFAULT 0,
    remaining_quantity  INTEGER NOT NULL,
    status              order_status NOT NULL DEFAULT 'pending',
    time_in_force       time_in_force NOT NULL DEFAULT 'gtc',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_market ON orders(market_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status) WHERE status IN ('pending', 'open', 'partially_filled');
CREATE INDEX IF NOT EXISTS idx_orders_market_side_price ON orders(market_id, side, price) WHERE status IN ('open', 'partially_filled');

CREATE TABLE IF NOT EXISTS trades (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    market_id           UUID NOT NULL REFERENCES markets(id),
    buyer_order_id      UUID NOT NULL REFERENCES orders(id),
    seller_order_id     UUID NOT NULL REFERENCES orders(id),
    buyer_id            UUID NOT NULL REFERENCES users(id),
    seller_id           UUID NOT NULL REFERENCES users(id),
    side                order_side NOT NULL,
    price               INTEGER NOT NULL CHECK (price >= 1 AND price <= 99),
    quantity            INTEGER NOT NULL CHECK (quantity > 0),
    executed_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trades_market ON trades(market_id);
CREATE INDEX IF NOT EXISTS idx_trades_buyer ON trades(buyer_id);
CREATE INDEX IF NOT EXISTS idx_trades_seller ON trades(seller_id);
CREATE INDEX IF NOT EXISTS idx_trades_executed ON trades(executed_at);

-- ============================================
-- POSITIONS
-- ============================================

CREATE TABLE IF NOT EXISTS positions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id),
    market_id           UUID NOT NULL REFERENCES markets(id),
    side                order_side NOT NULL,
    quantity            INTEGER NOT NULL DEFAULT 0,
    avg_entry_price     INTEGER NOT NULL DEFAULT 0,
    realized_pnl        BIGINT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, market_id, side)
);

CREATE INDEX IF NOT EXISTS idx_positions_user ON positions(user_id);
CREATE INDEX IF NOT EXISTS idx_positions_market ON positions(market_id);
CREATE INDEX IF NOT EXISTS idx_positions_user_active ON positions(user_id) WHERE quantity > 0;

-- ============================================
-- SOCIAL
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bio                 TEXT,
    privacy             privacy_level NOT NULL DEFAULT 'public',
    total_trades        INTEGER NOT NULL DEFAULT 0,
    total_profit        BIGINT NOT NULL DEFAULT 0,
    accuracy_rate       DECIMAL(5,2) NOT NULL DEFAULT 0,
    win_count           INTEGER NOT NULL DEFAULT 0,
    loss_count          INTEGER NOT NULL DEFAULT 0,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS follows (
    follower_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    followed_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (follower_id, followed_id),
    CHECK (follower_id != followed_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_followed ON follows(followed_id);

CREATE TABLE IF NOT EXISTS copy_trade_subscriptions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    copier_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    trader_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    max_per_trade       BIGINT NOT NULL DEFAULT 100,
    max_total           BIGINT NOT NULL DEFAULT 1000,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(copier_id, trader_id),
    CHECK (copier_id != trader_id)
);

CREATE TABLE IF NOT EXISTS comments (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    market_id           UUID NOT NULL REFERENCES markets(id),
    user_id             UUID NOT NULL REFERENCES users(id),
    parent_id           UUID REFERENCES comments(id),
    body                TEXT NOT NULL,
    upvotes             INTEGER NOT NULL DEFAULT 0,
    downvotes           INTEGER NOT NULL DEFAULT 0,
    status              comment_status NOT NULL DEFAULT 'visible',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_market ON comments(market_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id) WHERE parent_id IS NOT NULL;

-- ============================================
-- MARKET PROPOSALS
-- ============================================

CREATE TABLE IF NOT EXISTS market_proposals (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id),
    question            TEXT NOT NULL,
    description         TEXT,
    category            market_category NOT NULL,
    resolution_criteria TEXT NOT NULL,
    resolution_source   TEXT NOT NULL,
    close_time          TIMESTAMPTZ NOT NULL,
    upvotes             INTEGER NOT NULL DEFAULT 0,
    status              VARCHAR(20) NOT NULL DEFAULT 'pending',
    reviewed_by         UUID REFERENCES users(id),
    reviewed_at         TIMESTAMPTZ,
    market_id           UUID REFERENCES markets(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proposals_status ON market_proposals(status);

-- ============================================
-- NEWS AI
-- ============================================

CREATE TABLE IF NOT EXISTS articles (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source              VARCHAR(50) NOT NULL,
    source_id           VARCHAR(255),
    url                 TEXT NOT NULL,
    title               TEXT NOT NULL,
    content             TEXT,
    published_at        TIMESTAMPTZ,
    ingested_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    language            VARCHAR(5) DEFAULT 'en',
    category            VARCHAR(50),
    entities            JSONB,
    sentiment_score     DECIMAL(4,3),
    sentiment_label     sentiment_label,
    summary             TEXT,
    processed           BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE(source, source_id)
);

CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(published_at);
CREATE INDEX IF NOT EXISTS idx_articles_processed ON articles(processed) WHERE processed = FALSE;
CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source);

CREATE TABLE IF NOT EXISTS article_market_matches (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    article_id              UUID NOT NULL REFERENCES articles(id),
    market_id               UUID NOT NULL REFERENCES markets(id),
    relevance_score         DECIMAL(4,3) NOT NULL,
    impact_score            INTEGER NOT NULL CHECK (impact_score >= 1 AND impact_score <= 10),
    sentiment_direction     sentiment_direction NOT NULL DEFAULT 'neutral',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(article_id, market_id)
);

CREATE INDEX IF NOT EXISTS idx_article_matches_market ON article_market_matches(market_id);
CREATE INDEX IF NOT EXISTS idx_article_matches_article ON article_market_matches(article_id);

CREATE TABLE IF NOT EXISTS market_sentiment_aggregates (
    market_id               UUID NOT NULL REFERENCES markets(id),
    period                  sentiment_period NOT NULL,
    article_count           INTEGER NOT NULL DEFAULT 0,
    avg_sentiment           DECIMAL(4,3) NOT NULL DEFAULT 0,
    sentiment_trend         sentiment_trend NOT NULL DEFAULT 'stable',
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (market_id, period)
);

-- ============================================
-- PRICE HISTORY (TimescaleDB-ready)
-- ============================================

CREATE TABLE IF NOT EXISTS price_history (
    market_id           UUID NOT NULL REFERENCES markets(id),
    bucket              TIMESTAMPTZ NOT NULL,
    open_price          INTEGER NOT NULL,
    high_price          INTEGER NOT NULL,
    low_price           INTEGER NOT NULL,
    close_price         INTEGER NOT NULL,
    volume              BIGINT NOT NULL DEFAULT 0,
    trade_count         INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (market_id, bucket)
);

CREATE INDEX IF NOT EXISTS idx_price_history_market ON price_history(market_id, bucket DESC);

-- ============================================
-- NOTIFICATIONS
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type                VARCHAR(50) NOT NULL,
    title               TEXT NOT NULL,
    body                TEXT,
    data                JSONB,
    is_read             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id) WHERE is_read = FALSE;

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN SELECT unnest(ARRAY['users', 'wallets', 'markets', 'events', 'orders', 'positions', 'profiles', 'comments'])
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS trg_updated_at ON %I;
            CREATE TRIGGER trg_updated_at BEFORE UPDATE ON %I
            FOR EACH ROW EXECUTE FUNCTION update_updated_at();
        ', t, t);
    END LOOP;
END $$;
