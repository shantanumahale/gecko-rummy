-- Gecko Rummy Seed Data
-- Run with: make seed

-- Create test users
INSERT INTO users (id, email, password_hash, display_name, referral_code) VALUES
    ('00000000-0000-0000-0000-000000000001', 'alice@test.com', '$2a$10$placeholder_hash_alice', 'Alice', 'ALICE001'),
    ('00000000-0000-0000-0000-000000000002', 'bob@test.com', '$2a$10$placeholder_hash_bob', 'TraderBob', 'BOB00002'),
    ('00000000-0000-0000-0000-000000000003', 'charlie@test.com', '$2a$10$placeholder_hash_charlie', 'CharlieQ', 'CHARL003')
ON CONFLICT (id) DO NOTHING;

-- Create wallets with starting balance
INSERT INTO wallets (user_id, available_balance, reserved_balance, total_balance, lifetime_earned) VALUES
    ('00000000-0000-0000-0000-000000000001', 10000, 0, 10000, 10000),
    ('00000000-0000-0000-0000-000000000002', 10000, 0, 10000, 10000),
    ('00000000-0000-0000-0000-000000000003', 10000, 0, 10000, 10000)
ON CONFLICT (user_id) DO NOTHING;

-- Create profiles
INSERT INTO profiles (user_id) VALUES
    ('00000000-0000-0000-0000-000000000001'),
    ('00000000-0000-0000-0000-000000000002'),
    ('00000000-0000-0000-0000-000000000003')
ON CONFLICT (user_id) DO NOTHING;

-- Create signup bonus transactions
INSERT INTO transactions (wallet_id, type, amount, balance_after, description)
SELECT w.id, 'signup_bonus', 10000, 10000, 'Welcome to Gecko Rummy! Here are your starting Scales.'
FROM wallets w
WHERE NOT EXISTS (SELECT 1 FROM transactions t WHERE t.wallet_id = w.id AND t.type = 'signup_bonus');

-- Create sample events
INSERT INTO events (id, slug, title, description, category) VALUES
    ('10000000-0000-0000-0000-000000000001', 'fed-rate-june-2026', 'Federal Reserve June 2026 Meeting', 'Will the Federal Reserve cut interest rates at the June 2026 FOMC meeting?', 'economics'),
    ('10000000-0000-0000-0000-000000000002', 'btc-100k-2026', 'Bitcoin Price Milestones 2026', 'Bitcoin price target markets for 2026', 'crypto'),
    ('10000000-0000-0000-0000-000000000003', 'nba-finals-2026', 'NBA Finals 2026', 'Who will win the 2026 NBA Finals?', 'sports'),
    ('10000000-0000-0000-0000-000000000004', 'us-gdp-q2-2026', 'US GDP Q2 2026', 'US GDP growth rate for Q2 2026', 'economics'),
    ('10000000-0000-0000-0000-000000000005', 'hurricane-season-2026', 'Atlantic Hurricane Season 2026', 'How many major hurricanes will form in the 2026 Atlantic season?', 'climate')
ON CONFLICT (id) DO NOTHING;

-- Create sample markets
INSERT INTO markets (id, event_id, slug, question, description, category, market_type, status, yes_price, close_time, created_by) VALUES
    ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
     'fed-cut-june-2026', 'Will the Fed cut rates at the June 2026 FOMC meeting?',
     'Resolves YES if the Federal Reserve announces a rate cut at the June 2026 FOMC meeting.',
     'economics', 'binary', 'active', 62,
     '2026-06-15 18:00:00+00', '00000000-0000-0000-0000-000000000001'),

    ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002',
     'btc-above-150k-dec-2026', 'Will Bitcoin be above $150,000 on December 31, 2026?',
     'Resolves YES if BTC/USD price on CoinGecko is above $150,000 at midnight UTC on December 31, 2026.',
     'crypto', 'binary', 'active', 35,
     '2026-12-31 23:59:00+00', '00000000-0000-0000-0000-000000000001'),

    ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003',
     'celtics-win-nba-finals-2026', 'Will the Boston Celtics win the 2026 NBA Finals?',
     'Resolves YES if the Boston Celtics win the 2026 NBA Championship.',
     'sports', 'binary', 'active', 28,
     '2026-06-30 23:59:00+00', '00000000-0000-0000-0000-000000000002'),

    ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004',
     'us-gdp-q2-above-3', 'Will US GDP growth exceed 3% in Q2 2026?',
     'Resolves YES if the BEA advance estimate of Q2 2026 GDP growth is above 3.0%.',
     'economics', 'binary', 'active', 22,
     '2026-07-30 12:00:00+00', '00000000-0000-0000-0000-000000000002'),

    ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000005',
     'major-hurricanes-2026-above-4', 'Will there be more than 4 major hurricanes in the 2026 Atlantic season?',
     'Resolves YES if NOAA records more than 4 Category 3+ hurricanes in the 2026 Atlantic season.',
     'climate', 'binary', 'active', 45,
     '2026-11-30 23:59:00+00', '00000000-0000-0000-0000-000000000003')
ON CONFLICT (id) DO NOTHING;
