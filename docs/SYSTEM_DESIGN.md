# Gecko Rummy - System Design

## 1. Architecture Overview

Gecko Rummy follows a **microservices architecture** with event-driven communication. The system is designed for low-latency trading, high availability, and horizontal scalability.

```
                                    +-----------------+
                                    |   CDN (CF/AWS)  |
                                    +--------+--------+
                                             |
                                    +--------+--------+
                                    |  API Gateway /  |
                                    |  Load Balancer  |
                                    +--------+--------+
                                             |
                    +------------------------+------------------------+
                    |                        |                        |
           +--------+--------+    +---------+--------+    +---------+--------+
           |  Web App (React)|    | iOS App (Swift)  |    | Android (Kotlin) |
           +-----------------+    +------------------+    +------------------+
                    |                        |                        |
                    +------------------------+------------------------+
                                             |
                              +--------------+--------------+
                              |       API Gateway           |
                              |  (Kong / AWS API Gateway)   |
                              +--------------+--------------+
                                             |
          +----------+----------+----------+-+--+----------+----------+
          |          |          |          |     |          |          |
     +----+---+ +---+----+ +--+---+ +----+--+ +--+---+ +--+---+ +---+----+
     | Auth   | | Market | |Trade | |Settle-| | News | |Social| |Notifi- |
     |Service | |Service | |Engine| |ment   | | AI   | |Service| |cation |
     +----+---+ +---+----+ +--+---+ +----+--+ +--+---+ +--+---+ +---+----+
          |          |          |          |     |          |          |
          +----------+----------+----------+----+----------+----------+
                                             |
                              +--------------+--------------+
                              |     Message Bus (Kafka)     |
                              +--------------+--------------+
                                             |
          +----------+----------+----------+-+--+----------+
          |          |          |          |     |          |
     +----+---+ +---+----+ +--+---+ +----+--+ +--+---+ +--+----+
     |Postgres| | Redis  | |Timesle| |Elastic-| | S3  | |Scales |
     | (Main) | |(Cache) | |rieDB  | |search  | |     | |Wallet |
     +--------+ +--------+ +------+ +--------+ +-----+ +-------+
```

---

## 2. Core Services

### 2.1 API Gateway
**Purpose:** Single entry point for all client requests. Handles authentication, rate limiting, request routing, and protocol translation.

**Technology:** Kong or AWS API Gateway

**Responsibilities:**
- JWT validation and API key authentication
- Rate limiting (per-user, per-endpoint)
- Request/response transformation
- WebSocket upgrade handling
- TLS termination
- Geographic routing (latency optimization)

**Rate Limits:**
| Tier | REST | WebSocket Connections |
|------|------|---------------------|
| Free | 100 req/min | 2 |
| Pro | 1,000 req/min | 10 |
| Enterprise | Custom | Custom |
| Internal | Unlimited | Unlimited |

---

### 2.2 Auth Service
**Purpose:** User identity, authentication, and authorization.

**Technology:** Node.js (TypeScript)

**Data Store:** PostgreSQL

**Responsibilities:**
- User registration (email, Google OAuth, Apple Sign-In)
- Session management (JWT access tokens, refresh tokens)
- Optional multi-factor authentication (TOTP, email)
- Role-based access control (user, moderator, admin, market creator)
- API key management for programmatic access
- Referral code generation and tracking
- Auto-provision 10,000 Scales wallet on registration

**Key Endpoints:**
```
POST   /auth/register
POST   /auth/login
POST   /auth/refresh
POST   /auth/mfa/setup
POST   /auth/mfa/verify
POST   /auth/api-keys
DELETE /auth/api-keys/:id
GET    /auth/referral-code
POST   /auth/referral/redeem
```

**Security:**
- Passwords: Argon2id hashing
- Tokens: RS256 signed JWTs, 15-min access / 7-day refresh
- Brute force protection: progressive delays after failed attempts
- Session pinning: token bound to device fingerprint

---

### 2.3 Market Service
**Purpose:** Market lifecycle management -- creation, configuration, state transitions, and metadata.

**Technology:** Go

**Data Store:** PostgreSQL + Elasticsearch (for search)

**Responsibilities:**
- Market CRUD operations
- Market state machine (draft -> active -> closed -> resolving -> settled -> voided)
- Event and market grouping (multi-outcome, conditional, combo)
- Resolution source configuration
- Market search and discovery (full-text, category, filters)
- Community market proposals workflow

**Market State Machine:**
```
DRAFT --> ACTIVE --> CLOSED --> RESOLVING --> SETTLED
  |                    |           |
  +--> REJECTED        +--> VOIDED +--> DISPUTED --> SETTLED
```

**Key Endpoints:**
```
GET    /markets                    # List/search markets
GET    /markets/:id                # Market detail
POST   /markets                    # Create market (admin/creator)
PATCH  /markets/:id                # Update market metadata
GET    /markets/:id/orderbook      # Current order book snapshot
GET    /markets/:id/trades         # Recent trades
GET    /markets/:id/history        # Price history (OHLCV)
GET    /events                     # List events
GET    /events/:id                 # Event with grouped markets
POST   /markets/proposals          # Community market proposal
```

**Data Model - Market:**
```
market {
  id                UUID PK
  event_id          UUID FK -> events
  slug              VARCHAR UNIQUE
  question          TEXT
  description       TEXT
  category          ENUM(politics, sports, economics, crypto, climate, tech, culture, science, geopolitics, companies)
  market_type       ENUM(binary, multi_outcome, ranged, conditional, combo)
  status            ENUM(draft, active, closed, resolving, disputed, settled, voided)
  resolution_source TEXT          -- description of how this resolves
  resolution_data   JSONB         -- structured config for automated resolution
  open_time         TIMESTAMPTZ
  close_time        TIMESTAMPTZ
  resolution_time   TIMESTAMPTZ
  settled_time      TIMESTAMPTZ
  settled_outcome   ENUM(yes, no, voided) NULL
  yes_price         INTEGER       -- last traded price in Scales (1-99, cached)
  no_price          INTEGER       -- derived: 100 - yes_price
  volume            BIGINT        -- total contracts traded
  open_interest     BIGINT        -- outstanding contracts
  liquidity_score   DECIMAL(3,1)  -- computed from spread + depth
  created_by        UUID FK -> users
  created_at        TIMESTAMPTZ
  updated_at        TIMESTAMPTZ
}

event {
  id                UUID PK
  slug              VARCHAR UNIQUE
  title             TEXT
  description       TEXT
  category          ENUM
  image_url         TEXT
  markets           UUID[] -> markets
  created_at        TIMESTAMPTZ
}
```

---

### 2.4 Trading Engine
**Purpose:** The core matching engine. Manages the order book, matches orders, and executes trades. This is the most latency-sensitive component.

**Technology:** Rust

**Data Store:** In-memory order book + PostgreSQL (order persistence) + Kafka (trade events)

**Why Rust:** Predictable latency (no GC pauses), memory safety, high throughput. Target: <1ms order matching, 100K+ orders/second per market.

**Responsibilities:**
- Order book management (price-time priority CLOB)
- Order validation and risk checks
- Order matching and trade execution
- Atomic contract minting (YES buy + NO buy -> mint pair)
- AMM backstop for thin markets
- Position management
- Self-trade prevention
- Circuit breaker enforcement

**Order Book Architecture:**
```
Per Market:
  +-----------------------+
  |    Order Book         |
  |-----------------------|
  | YES Bids  | YES Asks  |    <-- Price-time priority sorted
  |-----------+-----------|
  | 62 SC x50 | 63 SC x30 |
  | 61 SC x80 | 64 SC x45 |
  | 60 SC x120| 65 SC x60 |
  +-----------+-----------+

  NO side is derived: NO bid @ 37 SC = YES ask @ 63 SC
  Unified book, no separate NO order book needed.
```

**Matching Logic:**
1. New order arrives -> validate (balance check, position limit, market status)
2. Check for matching resting orders (price-time priority)
3. If match found: execute trade, emit TradeExecuted event to Kafka
4. If partially filled: remaining quantity rests on book
5. If no match: entire order rests on book (limit) or cancelled (market/IOC)
6. Atomic minting: if YES buyer and NO buyer match at complementary prices, collect 100 Scales, mint contract pair

**Key Endpoints (internal, via gateway):**
```
POST   /orders                     # Place order
DELETE /orders/:id                 # Cancel order
GET    /orders                     # User's open orders
GET    /orders/:id                 # Order detail
GET    /positions                  # User's positions
```

**Data Model - Order:**
```
order {
  id                UUID PK
  user_id           UUID FK -> users
  market_id         UUID FK -> markets
  side              ENUM(yes, no)
  type              ENUM(market, limit, stop, stop_limit)
  action            ENUM(buy, sell)
  price             INTEGER NULL       -- in Scales (1-99), null for market orders
  stop_price        INTEGER NULL       -- for stop/stop-limit
  quantity           INTEGER
  filled_quantity   INTEGER DEFAULT 0
  remaining_quantity INTEGER
  status            ENUM(pending, open, partially_filled, filled, cancelled, expired, rejected)
  time_in_force     ENUM(gtc, ioc, fok)
  created_at        TIMESTAMPTZ
  updated_at        TIMESTAMPTZ
}

trade {
  id                UUID PK
  market_id         UUID FK -> markets
  buyer_order_id    UUID FK -> orders
  seller_order_id   UUID FK -> orders
  buyer_id          UUID FK -> users
  seller_id         UUID FK -> users
  side              ENUM(yes, no)
  price             INTEGER          -- in Scales
  quantity          INTEGER
  executed_at       TIMESTAMPTZ
}

position {
  id                UUID PK
  user_id           UUID FK -> users
  market_id         UUID FK -> markets
  side              ENUM(yes, no)
  quantity          INTEGER
  avg_entry_price   INTEGER          -- in Scales
  realized_pnl      BIGINT           -- in Scales (can be negative)
  created_at        TIMESTAMPTZ
  updated_at        TIMESTAMPTZ
  UNIQUE(user_id, market_id, side)
}
```

---

### 2.5 Scales Wallet Service
**Purpose:** Manages user Scales balances, virtual currency distribution, and settlement payouts.

**Technology:** Go

**Data Store:** PostgreSQL (with strict serializable isolation for balance operations)

**Responsibilities:**
- User Scales balance management (available, reserved/locked, total)
- Initial balance provisioning (10,000 SC on signup)
- Referral bonus distribution (2,500 SC to both parties)
- Daily login bonus and streak tracking
- Achievement reward distribution
- Trade settlement (debit/credit on trade execution)
- Market settlement payouts (batch credit winners)
- Bankruptcy protection (auto-refill to 1,000 SC if below 100, once per week)
- Daily trade counter (enforce 1,000 trades/day limit)
- Transaction history and audit trail

**Critical Invariant:** `available_balance + reserved_balance = total_balance` at all times. All balance mutations happen within database transactions with serializable isolation.

**Data Model:**
```
wallet {
  id                UUID PK
  user_id           UUID FK -> users UNIQUE
  available_balance BIGINT CHECK >= 0          -- Scales (whole units)
  reserved_balance  BIGINT CHECK >= 0          -- locked for open orders
  total_balance     BIGINT CHECK >= 0
  lifetime_earned   BIGINT DEFAULT 10000       -- total Scales ever received
  lifetime_traded   BIGINT DEFAULT 0           -- total Scales wagered
  trades_today      INTEGER DEFAULT 0          -- reset daily at midnight UTC
  trades_today_reset_at TIMESTAMPTZ
  last_bankruptcy_refill TIMESTAMPTZ NULL
  updated_at        TIMESTAMPTZ
}

transaction {
  id                UUID PK
  wallet_id         UUID FK -> wallets
  type              ENUM(signup_bonus, referral_bonus, daily_bonus, streak_bonus,
                         achievement_reward, leaderboard_prize, tier_bonus,
                         bankruptcy_refill, trade_debit, trade_credit,
                         settlement_credit, settlement_debit, refund,
                         market_creation_reward)
  amount            BIGINT
  balance_after     BIGINT
  reference_id      UUID NULL       -- order_id, trade_id, settlement_id
  reference_type    VARCHAR NULL
  description       TEXT            -- human-readable description
  created_at        TIMESTAMPTZ
}

daily_bonus_log {
  user_id           UUID FK -> users
  date              DATE
  streak_length     INTEGER
  amount            BIGINT          -- 100 SC base, 500 SC for 7-day streak
  PRIMARY KEY(user_id, date)
}

achievement {
  id                UUID PK
  user_id           UUID FK -> users
  achievement_type  VARCHAR         -- first_trade, first_win, streak_10, etc.
  scales_awarded    BIGINT
  earned_at         TIMESTAMPTZ
  UNIQUE(user_id, achievement_type)
}
```

---

### 2.6 Settlement Service
**Purpose:** Resolves markets and distributes payouts.

**Technology:** Go

**Data Store:** PostgreSQL + external data feeds

**Responsibilities:**
- Automated resolution via data feed integrations
  - FRED API (economics)
  - Sportradar / ESPN (sports)
  - CoinGecko (crypto)
  - NOAA/NWS (weather)
  - Custom scrapers for other sources
- Editorial resolution workflow (admin dashboard)
- Community dispute handling
- Batch settlement (credit winners, zero-out losers)
- Settlement audit trail

**Resolution Flow:**
```
Market closes
  --> Check resolution_data config
  --> IF automated source:
        Poll data feed --> Compare to resolution criteria
        --> IF clear outcome: resolve + settle
        --> IF ambiguous: escalate to editorial
  --> IF editorial:
        Queue for review --> Committee votes (2-of-3)
        --> Resolve + settle
  --> IF disputed:
        Require stake bond --> Community arbitration panel
        --> Hidden vote (48h) --> Resolve + settle
```

---

### 2.7 News AI Service (Gecko Brain)
**Purpose:** Ingests news, processes with AI/NLP, and serves relevant intelligence to markets and users.

**Technology:** Python (FastAPI)

**Data Store:** Elasticsearch (articles) + PostgreSQL (processing state) + Redis (caching)

**ML Stack:** spaCy, Hugging Face Transformers, Sentence Transformers, VADER

**Responsibilities:**
- News ingestion from multiple APIs (scheduled + real-time)
- Entity extraction and classification
- Semantic market matching (news article <-> active markets)
- Sentiment analysis (per-article and aggregated per-market)
- Impact scoring
- AI summary generation
- Gecko Chat (conversational research assistant via RAG)
- Smart alert triggering

**Pipeline Architecture:**
```
+-------------+     +-------------+     +-----------+     +-----------+
| Ingestors   | --> | Processing  | --> | Enrichment| --> | Delivery  |
|             |     | Pipeline    |     | Pipeline  |     |           |
| - NewsData  |     | - Dedup     |     | - NER     |     | - API     |
| - Guardian  |     | - Clean     |     | - Matching|     | - WebSocket|
| - RSS       |     | - Normalize |     | - Sentiment|    | - Push    |
| - FRED      |     |             |     | - Impact  |     | - Email   |
| - CoinGecko |     |             |     | - Summary |     |           |
| - NOAA      |     |             |     |           |     |           |
| - Reddit    |     |             |     |           |     |           |
| - X/Twitter |     |             |     |           |     |           |
+-------------+     +-------------+     +-----------+     +-----------+
```

**Data Model:**
```
article {
  id                UUID PK
  source            VARCHAR
  source_id         VARCHAR         -- external article ID
  url               TEXT
  title             TEXT
  content           TEXT
  published_at      TIMESTAMPTZ
  ingested_at       TIMESTAMPTZ
  language          VARCHAR(5)
  category          VARCHAR
  entities          JSONB           -- extracted entities [{type, value, salience}]
  sentiment_score   DECIMAL(3,2)    -- -1.0 to 1.0
  sentiment_label   ENUM(positive, negative, neutral)
  summary           TEXT            -- AI-generated
  processed         BOOLEAN DEFAULT FALSE
}

article_market_match {
  id                UUID PK
  article_id        UUID FK -> articles
  market_id         UUID FK -> markets
  relevance_score   DECIMAL(3,2)    -- 0.0 to 1.0
  impact_score      INTEGER         -- 1-10
  sentiment_direction ENUM(bullish_yes, bearish_yes, neutral)
  created_at        TIMESTAMPTZ
}

market_sentiment_aggregate {
  market_id         UUID FK -> markets
  period            ENUM(1h, 6h, 24h, 7d)
  article_count     INTEGER
  avg_sentiment     DECIMAL(3,2)
  sentiment_trend   ENUM(improving, stable, declining)
  updated_at        TIMESTAMPTZ
  PRIMARY KEY(market_id, period)
}
```

**Gecko Chat (RAG Architecture):**
```
User question
  --> Retrieve relevant articles from Elasticsearch (BM25 + vector search)
  --> Retrieve market data (price history, order book, resolution info)
  --> Construct prompt with retrieved context
  --> LLM generates response (Claude API or local model)
  --> Return with source citations
```

---

### 2.8 Social Service
**Purpose:** Profiles, follows, leaderboards, copy trading, comments.

**Technology:** Node.js (TypeScript)

**Data Store:** PostgreSQL + Redis (leaderboard caches)

**Responsibilities:**
- Trader profiles and privacy settings
- Follow/unfollow relationships
- Activity feed generation
- Leaderboard computation (scheduled + real-time updates)
- Copy trading subscription management
- Market comments (CRUD, moderation queue, votes)
- Market proposals (community creation workflow)

**Data Model:**
```
profile {
  user_id           UUID PK FK -> users
  display_name      VARCHAR
  bio               TEXT
  avatar_url        TEXT
  privacy           ENUM(public, stats_only, private)
  total_trades      INTEGER
  total_profit      BIGINT          -- in Scales
  accuracy_rate     DECIMAL(4,2)
  tier              ENUM(gecko, chameleon, komodo, dragon)
  joined_at         TIMESTAMPTZ
}

follow {
  follower_id       UUID FK -> users
  followed_id       UUID FK -> users
  created_at        TIMESTAMPTZ
  PRIMARY KEY(follower_id, followed_id)
}

copy_trade_subscription {
  id                UUID PK
  copier_id         UUID FK -> users
  trader_id         UUID FK -> users
  max_per_trade     BIGINT          -- max Scales per copied trade
  max_total         BIGINT          -- max total Scales exposure
  active            BOOLEAN DEFAULT TRUE
  created_at        TIMESTAMPTZ
}

comment {
  id                UUID PK
  market_id         UUID FK -> markets
  user_id           UUID FK -> users
  parent_id         UUID FK -> comments NULL
  body              TEXT
  upvotes           INTEGER DEFAULT 0
  downvotes         INTEGER DEFAULT 0
  status            ENUM(visible, hidden, deleted)
  created_at        TIMESTAMPTZ
}
```

---

### 2.9 Notification Service
**Purpose:** Multi-channel notification delivery.

**Technology:** Node.js (TypeScript)

**Data Store:** PostgreSQL + Redis (deduplication)

**Channels:**
- Push notifications (APNs + FCM)
- Email (SendGrid / AWS SES)
- In-app notification center
- WebSocket (real-time in-app)
- SMS (Twilio, for critical security alerts only)

**Notification Types:**
```
- trade_executed         (order filled)
- position_alert         (price move on open position)
- market_resolving       (market entering resolution)
- settlement_complete    (payout received)
- news_alert             (breaking news for your positions)
- social_alert           (followed trader activity, comment reply)
- system_alert           (Scales earned, tier upgrade, achievement unlocked, security)
- scales_earned          (referral bonus, daily bonus, achievement reward)
- gecko_briefing         (daily AI digest)
```

**User Preferences:**
Each user configures per-type delivery channel preferences (push, email, in-app, off).

---

## 3. Data Infrastructure

### 3.1 Databases

| Store | Technology | Purpose |
|-------|-----------|---------|
| **Primary DB** | PostgreSQL 16 | Users, markets, orders, trades, positions, wallets, transactions |
| **Cache** | Redis Cluster | Session cache, order book snapshots, leaderboards, rate limiting, pub/sub |
| **Time Series** | TimescaleDB (Postgres extension) | Price history (OHLCV), volume history, market analytics |
| **Search** | Elasticsearch | Market search, news article search, full-text queries |
| **Object Storage** | S3 / R2 | User uploads, market images, static assets, data exports |
| **Message Bus** | Apache Kafka | Event streaming: trades, price updates, news events, notifications |

### 3.2 Key Kafka Topics
```
trades.executed          -- every trade, consumed by: wallet, market, social, analytics
orders.placed            -- new orders, consumed by: trading engine, analytics
orders.cancelled         -- cancelled orders
markets.state_changed    -- market status transitions
markets.price_updated    -- last price changes (throttled to 1/sec per market)
news.article_ingested    -- new articles from ingestors
news.article_processed   -- enriched articles ready for delivery
news.alert_triggered     -- smart alert for user delivery
settlements.completed    -- market settled, consumed by: wallet, notification
users.activity           -- user actions for feed generation
scales.earned            -- bonus/reward events, consumed by: wallet, notification, analytics
scales.daily_reset       -- daily trade counter reset at midnight UTC
```

### 3.3 Caching Strategy
| Data | Cache | TTL | Invalidation |
|------|-------|-----|-------------|
| Market metadata | Redis | 5 min | On update |
| Order book snapshot | Redis | 100ms | On trade/order |
| Last trade price | Redis | Real-time | On trade |
| User session | Redis | 15 min | On logout/refresh |
| Leaderboard | Redis | 5 min | Scheduled recompute |
| News feed per market | Redis | 2 min | On new match |
| Market search results | Elasticsearch | 30 sec | On market change |

---

## 4. Real-Time Communication

### 4.1 WebSocket Architecture
```
Client <--WSS--> API Gateway <--> WebSocket Service <--> Kafka Consumer Groups
```

**Channels (subscription-based):**
```
market:{id}:orderbook     -- real-time order book updates (diffs, not full snapshots)
market:{id}:trades        -- trade tape
market:{id}:price         -- last price + OHLCV update
market:{id}:news          -- new AI-matched articles
portfolio:{user_id}       -- position P&L updates
notifications:{user_id}   -- personal notification stream
```

**Protocol:** JSON over WSS. Messages include sequence numbers for gap detection. Client sends heartbeat every 30s. Server disconnects idle clients after 60s.

### 4.2 API Design Principles
- REST for CRUD operations
- WebSocket for real-time streaming
- FIX 4.4 for institutional trading (Phase 2)
- All responses include request ID for tracing
- Pagination: cursor-based (not offset)
- Versioning: URL path (`/v1/`, `/v2/`)
- Error format: `{ error: { code, message, details } }`

---

## 5. Infrastructure

### 5.1 Cloud Architecture
**Primary Cloud:** AWS

| Component | AWS Service |
|-----------|-------------|
| Compute (services) | EKS (Kubernetes) |
| Compute (trading engine) | EC2 bare metal (latency-sensitive) |
| Database | RDS PostgreSQL (Multi-AZ) |
| Cache | ElastiCache Redis Cluster |
| Search | OpenSearch |
| Message Bus | MSK (Managed Kafka) |
| Object Storage | S3 |
| CDN | CloudFront |
| DNS | Route 53 |
| Secrets | AWS Secrets Manager |
| Monitoring | CloudWatch + Datadog |
| CI/CD | GitHub Actions + ArgoCD |

### 5.2 Deployment Strategy
- **Kubernetes** for all services except trading engine
- **Trading engine** on dedicated EC2 instances (c7g.metal) with kernel bypass networking
- **Blue/green deployments** for zero-downtime releases
- **Canary releases** for trading engine changes (route 5% of markets to canary)
- **Multi-AZ** deployment within single region (us-east-1)
- **DR region** (us-west-2) with async replication for disaster recovery

### 5.3 Scaling Targets
| Metric | Target |
|--------|--------|
| Order matching latency | < 1ms p99 |
| API response time | < 100ms p95 |
| WebSocket message delivery | < 50ms p95 |
| Concurrent WebSocket connections | 500K |
| Orders per second (peak) | 100K |
| Markets supported concurrently | 10K |
| News articles processed per hour | 50K |
| Uptime | 99.95% (excludes planned maintenance) |

---

## 6. Security

### 6.1 Application Security
- All traffic over TLS 1.3
- JWT authentication with short-lived tokens (15 min)
- API keys for programmatic access (scoped permissions)
- Input validation on all endpoints (schema validation middleware)
- SQL injection prevention (parameterized queries, ORM)
- XSS prevention (CSP headers, output encoding)
- CSRF protection (SameSite cookies + CSRF tokens)
- Rate limiting at gateway and per-service level
- DDoS protection (AWS Shield + WAF)

### 6.2 Data Security
- Encryption at rest (AES-256 for databases, S3 SSE)
- Encryption in transit (TLS 1.3)
- PII stored in dedicated encrypted columns
- Database audit logging for all balance mutations
- Secrets in AWS Secrets Manager (never in code/config)
- SOC 2 Type II compliance target

### 6.3 Virtual Economy Integrity
- Double-entry bookkeeping for all Scales balance changes
- Reconciliation jobs (every 5 minutes) comparing wallet balances to transaction sums
- Anomaly detection on trading patterns (velocity checks, unusual volumes)
- Multi-account detection (device fingerprinting, IP clustering) to prevent Scales farming
- Referral fraud detection (self-referral, coordinated bonus abuse)
- Daily trade limit enforcement at both application and database level

---

## 7. Observability

### 7.1 Monitoring Stack
| Layer | Tool |
|-------|------|
| Metrics | Datadog (custom metrics, APM traces) |
| Logs | Datadog Logs (structured JSON logging from all services) |
| Traces | Datadog APM (distributed tracing across services) |
| Alerts | Datadog Monitors + PagerDuty |
| Dashboards | Datadog + Grafana (for Kafka/DB specific) |
| Error tracking | Sentry |
| Uptime | Datadog Synthetic Monitoring |

### 7.2 Key Dashboards
- **Trading**: Order throughput, match latency, order book depth, spread distribution
- **Platform Health**: Request rates, error rates, latency percentiles per service
- **Business**: Volume, DAU/MAU, new registrations, referral conversion, Scales in circulation, premium subscribers
- **News AI**: Ingestion rate, processing latency, match accuracy, alert volume
- **Infrastructure**: CPU, memory, disk, network per service, Kafka lag, DB connections

### 7.3 Critical Alerts
| Alert | Condition | Severity |
|-------|-----------|----------|
| Trading engine down | No heartbeat for 10s | P0 |
| Order match latency | p99 > 10ms for 1 min | P1 |
| API error rate | > 1% for 5 min | P1 |
| Balance reconciliation mismatch | Any discrepancy | P0 |
| Kafka consumer lag | > 10K messages for 5 min | P1 |
| Database replication lag | > 5s | P1 |
| Circuit breaker triggered | Any market | P2 |
| Settlement failure | Any market | P1 |

---

## 8. Third-Party Integrations

| Integration | Purpose | Service |
|-------------|---------|---------|
| **Stripe** | Premium tier subscriptions, cosmetic purchases | Monetization |
| **SendGrid** | Transactional email, daily digest | Notification Service |
| **APNs / FCM** | Push notifications | Notification Service |
| **Sportradar** | Sports data feeds | Settlement Service |
| **FRED** | Economic data | Settlement + News AI |
| **CoinGecko** | Crypto data | Settlement + News AI |
| **NOAA** | Weather data | Settlement + News AI |
| **NewsData.io** | News articles | News AI Service |
| **Guardian API** | News articles | News AI Service |
| **The Odds API** | Sports odds data | News AI Service |
| **OpenFEC** | Election/campaign data | News AI + Settlement |
| **Datadog** | Monitoring, APM, logs | All Services |
| **Sentry** | Error tracking | All Services |
| **LaunchDarkly** | Feature flags | All Services |
| **Cloudflare** | CDN, DDoS protection | Infrastructure |
