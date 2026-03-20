# Gecko Rummy - Execution Plan

## 1. Team Structure

### Core Engineering (Phase 1 Target: 12-15 people)

| Role | Count | Focus |
|------|-------|-------|
| **Engineering Lead** | 1 | Architecture, tech decisions, code review |
| **Backend - Trading Engine** | 2 | Rust matching engine, order book, risk checks |
| **Backend - Platform** | 3 | Go/Node services: markets, wallets, settlement, auth |
| **Backend - AI/ML** | 2 | Python news pipeline, NLP models, Gecko Chat |
| **Frontend - Web** | 2 | React SPA, trading UI, real-time data |
| **Frontend - Mobile** | 2 | iOS (Swift) + Android (Kotlin) |
| **DevOps / SRE** | 1 | AWS, Kubernetes, CI/CD, monitoring |
| **QA** | 1 | Testing strategy, automation, trading edge cases |

### Non-Engineering (Phase 1)

| Role | Count | Focus |
|------|-------|-------|
| **Product Manager** | 1 | Roadmap, user research, prioritization |
| **Designer (UI/UX)** | 1 | Design system, trading UX, mobile |
| **Legal / Compliance** | 1 | Terms of service, content policy, virtual currency regulations |
| **Operations / Market Analyst** | 1 | Market creation, editorial resolution, content |

---

## 2. Phased Roadmap

### Phase 0: Foundation (Weeks 1-6)

**Goal:** Infrastructure, core data models, developer tooling, design system.

**Deliverables:**
- [ ] Repository setup: monorepo structure, CI/CD pipeline (GitHub Actions)
- [ ] AWS infrastructure provisioning (Terraform)
  - VPC, EKS cluster, RDS PostgreSQL, ElastiCache Redis, MSK Kafka
  - Dev, staging, production environments
- [ ] Database schema: users, markets, orders, trades, positions, wallets, transactions
- [ ] Auth service: registration, login, JWT, MFA, API keys
- [ ] Scales wallet service: balance management, signup bonus (10K SC), referral system, daily bonuses
- [ ] API gateway setup (Kong on EKS) with rate limiting and JWT validation
- [ ] Design system: component library, color palette, typography, trading UI patterns
- [ ] UI wireframes and high-fidelity mockups for all key screens
- [ ] Legal: Terms of Service, Privacy Policy, virtual currency disclaimer (not gambling, no real money)

**Tech Decisions Locked:**
- Rust for trading engine
- Go for platform services (market, wallet, settlement)
- TypeScript/Node for social + notification services
- Python/FastAPI for AI services
- React + TypeScript for web
- Swift (iOS) + Kotlin (Android) for mobile
- PostgreSQL + Redis + Kafka + Elasticsearch

---

### Phase 1: Core Trading (Weeks 7-16)

**Goal:** Functional trading platform with binary markets. Internal testing only.

**Deliverables:**

**Trading Engine (Rust):**
- [ ] In-memory order book (price-time priority CLOB)
- [ ] Order types: market, limit
- [ ] Order matching and atomic contract minting
- [ ] Position tracking
- [ ] Balance reservation on order placement, release on cancel
- [ ] Trade event emission to Kafka
- [ ] Self-trade prevention
- [ ] Basic circuit breaker (halt on 30%+ move in 1 min)

**Market Service (Go):**
- [ ] Market CRUD with state machine
- [ ] Binary market support
- [ ] Market listing, search, and filtering (Elasticsearch)
- [ ] Category taxonomy
- [ ] Price history storage (TimescaleDB OHLCV)

**Scales Wallet Service (Go):**
- [ ] Signup bonus: auto-provision 10,000 Scales on registration
- [ ] Trade settlement (debit buyer, credit seller -- no fees)
- [ ] Transaction history with double-entry bookkeeping
- [ ] Balance reconciliation job
- [ ] Daily trade counter (enforce 1,000/day limit)
- [ ] Referral system: generate codes, validate, distribute 2,500 SC to both parties
- [ ] Daily login bonus (100 SC, 500 SC for 7-day streak)
- [ ] Bankruptcy protection (auto-refill to 1,000 SC if below 100, once/week)

**Web Frontend (React):**
- [ ] Home feed with market cards
- [ ] Market detail page: price chart, order book, trade panel
- [ ] Portfolio page: open positions, P&L, trade history
- [ ] Explore page: category browsing, search
- [ ] Responsive design (desktop + tablet)
- [ ] WebSocket integration for real-time order book + price updates

**Quality:**
- [ ] Integration test suite for trading engine (order matching correctness)
- [ ] Load testing: target 10K orders/sec
- [ ] Scales balance invariant testing (no unaccounted Scales creation)
- [ ] Internal alpha testing with team

---

### Phase 2: AI News + Advanced Trading (Weeks 17-26)

**Goal:** AI news intelligence, advanced order types, multi-outcome markets, settlement system.

**Deliverables:**

**News AI Service (Python):**
- [ ] News ingestors: NewsData.io, Guardian API, Google News RSS
- [ ] Data feed ingestors: FRED, CoinGecko, NOAA, OpenFEC
- [ ] Deduplication and normalization pipeline
- [ ] Entity extraction (spaCy NER)
- [ ] Market matching (Sentence Transformers semantic similarity)
- [ ] Sentiment analysis (FinBERT + VADER ensemble)
- [ ] Impact scoring model (sentiment * relevance * source authority)
- [ ] AI summary generation (LLM integration)
- [ ] Article storage in Elasticsearch
- [ ] REST API: articles by market, articles by category, trending
- [ ] WebSocket: real-time article push to matched markets

**Gecko Brain Features:**
- [ ] Market News Tab on every market page
- [ ] Sentiment indicator per article (bullish/bearish/neutral)
- [ ] Market-level sentiment aggregate (1h, 6h, 24h, 7d)
- [ ] Market Consensus vs News Sentiment gauge
- [ ] Smart Alerts: push notification when high-impact news matches user's position
- [ ] Gecko Briefing: daily AI digest email/push

**Advanced Trading:**
- [ ] Stop orders and stop-limit orders
- [ ] Time-in-force: IOC, FOK
- [ ] Multi-outcome markets (event grouping, arbitrage consistency)
- [ ] Ranged markets
- [ ] AMM backstop for thin markets (constant-product, auto-disable on tight spread)

**Settlement Service (Go):**
- [ ] Automated resolution via data feeds (FRED, Sportradar, CoinGecko, NOAA)
- [ ] Editorial resolution workflow (admin dashboard)
- [ ] Batch settlement (credit winners, zero losers)
- [ ] Settlement audit trail

**Quality:**
- [ ] NLP pipeline accuracy benchmarks (relevance, sentiment)
- [ ] Settlement correctness testing (every resolution path)
- [ ] End-to-end trading flow tests (order -> trade -> settlement -> payout)

---

### Phase 3: Social + Mobile (Weeks 27-36)

**Goal:** Social features, native mobile apps, community market creation.

**Deliverables:**

**Social Service (TypeScript):**
- [ ] Trader profiles (public/stats-only/private)
- [ ] Follow/unfollow
- [ ] Activity feed (followed traders' trades and comments)
- [ ] Leaderboards: all-time, monthly, accuracy, category, rising stars
- [ ] Copy trading: subscribe to trader, auto-mirror positions with limits
- [ ] Market comments: threaded, upvote/downvote, moderation tools
- [ ] Share: social cards for Twitter/X, Discord, link preview

**Community Markets:**
- [ ] Market proposal form (question, resolution criteria, source, category, expiration)
- [ ] Community upvoting on proposals
- [ ] Editorial review queue and approval workflow
- [ ] Creator recognition badge and fee share

**Mobile Apps:**
- [ ] iOS native app (Swift/SwiftUI)
  - Full trading: market orders, limit orders, stop orders
  - Real-time order book and price charts
  - Portfolio with live P&L
  - News feed with AI summaries
  - Push notifications
  - Face ID / Touch ID authentication
- [ ] Android native app (Kotlin/Jetpack Compose)
  - Feature parity with iOS
  - Material Design 3
  - Biometric authentication

**Notification Service (TypeScript):**
- [ ] Multi-channel: push (APNs/FCM), email (SendGrid), in-app, WebSocket
- [ ] User preference management (per-type, per-channel)
- [ ] Smart alert delivery from News AI
- [ ] Gecko Briefing daily digest delivery
- [ ] Notification center in-app UI

**Quality:**
- [ ] Mobile UI testing across device sizes
- [ ] Copy trading accuracy testing
- [ ] Push notification reliability testing
- [ ] Leaderboard computation correctness

---

### Phase 4: Polish + Beta (Weeks 37-44)

**Goal:** Production hardening, compliance, private beta launch.

**Deliverables:**

**Compliance & Legal:**
- [ ] Terms of Service, Privacy Policy, Market Rules
- [ ] Virtual currency disclaimer (no real money, not gambling)
- [ ] Age verification (13+ or 18+ depending on jurisdiction)
- [ ] GDPR/CCPA compliance for user data
- [ ] Multi-account detection and prevention
- [ ] Responsible usage features (cool-down periods, self-imposed trade limits)

**Platform Hardening:**
- [ ] Penetration testing and security audit
- [ ] Load testing at 10x expected launch traffic
- [ ] Chaos engineering (service failure, database failover, Kafka partition loss)
- [ ] Disaster recovery drill (failover to DR region)
- [ ] Scales reconciliation hardening (every 5 min, alerting on any discrepancy)
- [ ] Circuit breaker tuning
- [ ] Market surveillance system (wash trading, multi-accounting, Scales farming detection)

**Gecko Chat (AI Research Assistant):**
- [ ] RAG pipeline: Elasticsearch vector search + BM25 hybrid retrieval
- [ ] LLM integration (Claude API) for conversational responses
- [ ] Context: news articles, market data, price history, resolution info
- [ ] Source citations in every response
- [ ] Guardrails: no financial advice, no predictions, information only
- [ ] Rate limiting per user

**UX Polish:**
- [ ] Onboarding flow with interactive tutorial
- [ ] Quick-trade cards (swipe YES/NO on mobile)
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Dark mode
- [ ] Performance optimization (LCP < 1.5s, FID < 50ms)
- [ ] Offline support (cached market data, queued orders)

**Private Beta:**
- [ ] Invite 1,000-5,000 users (prediction enthusiasts, news junkies, competitive gamers)
- [ ] Seed 50+ markets across all core categories
- [ ] Liquidity bootstrap: platform AMM bots + generous signup Scales ensure active markets
- [ ] Feedback collection (in-app, Discord, email)
- [ ] Bug bounty program

---

### Phase 5: Public Launch (Weeks 45-52)

**Goal:** Global public launch.

**Deliverables:**

**Launch Readiness:**
- [ ] Address all critical/high beta feedback
- [ ] Scale infrastructure for 10x beta traffic
- [ ] 24/7 on-call rotation established
- [ ] Customer support (Intercom or Zendesk) with AI-assisted triage
- [ ] Content: 200+ active markets across all categories
- [ ] Liquidity: target <5 cent spread on top 50 markets

**Launch Features:**
- [ ] Conditional markets
- [ ] Combo markets (parlays)
- [ ] API documentation site (developer portal)
- [ ] Public REST + WebSocket API
- [ ] SDKs: TypeScript, Python (community: Rust, Go)

**Growth:**
- [ ] Referral program live (2,500 SC each, viral loop optimization)
- [ ] Market creator incentive program (500 SC for markets reaching 100+ trades)
- [ ] Content partnerships (media outlets embedding Gecko Rummy predictions)
- [ ] Premium tier launch (Gecko Pro $9.99/mo)
- [ ] Data licensing partnerships (media, research firms)
- [ ] Cosmetic shop (avatars, themes, badges -- real-money microtransactions)
- [ ] Seasonal competitions (March Madness bracket challenge, Election season, etc.)

**Marketing:**
- [ ] Launch PR: tech press, finance press, crypto press
- [ ] Social media presence (Twitter/X, Discord community)
- [ ] SEO: market pages optimized for "will X happen" queries
- [ ] Influencer partnerships (finance/politics content creators)

---

## 3. Technical Milestones & Gates

Each phase has a gate review before proceeding.

| Gate | Criteria |
|------|----------|
| **Phase 0 -> 1** | Infra up, schemas migrated, auth + Scales wallet functional, design system ready |
| **Phase 1 -> 2** | Can place and match orders, positions track correctly, balances reconcile, web UI functional |
| **Phase 2 -> 3** | News pipeline running, AI features functional, settlement works for all resolution types, advanced orders work |
| **Phase 3 -> 4** | Mobile apps functional, social features work, copy trading tested, notifications reliable |
| **Phase 4 -> Beta** | Security audit passed, load test passed, legal review complete, 50+ markets seeded, anti-fraud systems active |
| **Beta -> Launch** | <0.1% critical bug rate, NPS > 40, liquidity targets met, Scales economy balanced |

---

## 4. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Low initial engagement / liquidity | High | High | AMM backstop, generous signup Scales, referral bonuses, seeded markets with bot liquidity |
| Scales farming / multi-accounting | High | Medium | Device fingerprinting, IP clustering, behavioral analysis, referral fraud detection |
| Users don't find virtual currency compelling enough | Medium | High | Strong gamification (tiers, streaks, achievements, leaderboards), social competition, seasonal events |
| Trading engine latency issues | Low | High | Rust + bare metal EC2, extensive load testing, horizontal partitioning by market |
| News AI produces inaccurate sentiment | Medium | Medium | Ensemble models, human review sampling, user feedback loop, conservative impact thresholds |
| Competitor copies AI features | Medium | Low | First-mover advantage, continuous iteration, proprietary data flywheel |
| Security breach / account compromise | Low | High | Penetration testing, bug bounty, 2FA option, device fingerprinting |
| Team hiring delays | Medium | Medium | Start hiring in Phase 0, competitive comp, remote-friendly |
| Classified as gambling in some jurisdictions | Low | Medium | Clear virtual currency disclaimer, no real-money prizes, legal review per market |

---

## 5. Technology Stack Summary

| Layer | Technology |
|-------|-----------|
| **Trading Engine** | Rust |
| **Platform Services** | Go |
| **Social/Notification** | TypeScript (Node.js) |
| **AI/ML Services** | Python (FastAPI) |
| **Web Frontend** | React + TypeScript + Vite |
| **iOS** | Swift + SwiftUI |
| **Android** | Kotlin + Jetpack Compose |
| **Primary Database** | PostgreSQL 16 |
| **Time Series** | TimescaleDB |
| **Cache** | Redis Cluster |
| **Search** | Elasticsearch |
| **Message Bus** | Apache Kafka |
| **Object Storage** | AWS S3 |
| **Container Orchestration** | Kubernetes (EKS) |
| **CI/CD** | GitHub Actions + ArgoCD |
| **Infrastructure as Code** | Terraform |
| **Monitoring** | Datadog + Sentry |
| **CDN** | CloudFront |
| **Feature Flags** | LaunchDarkly |

---

## 6. Repository Structure

```
gecko-rummy/
├── docs/                        # This documentation
├── infra/                       # Terraform modules
│   ├── modules/
│   ├── environments/
│   │   ├── dev/
│   │   ├── staging/
│   │   └── prod/
│   └── main.tf
├── services/
│   ├── trading-engine/          # Rust
│   ├── market-service/          # Go
│   ├── scales-wallet-service/   # Go
│   ├── settlement-service/      # Go
│   ├── auth-service/            # TypeScript
│   ├── social-service/          # TypeScript
│   ├── notification-service/    # TypeScript
│   └── news-ai-service/        # Python
├── clients/
│   ├── web/                     # React SPA
│   ├── ios/                     # Swift
│   └── android/                 # Kotlin
├── packages/                    # Shared libraries
│   ├── proto/                   # Protobuf/gRPC definitions
│   ├── sdk-typescript/          # Public TypeScript SDK
│   └── sdk-python/              # Public Python SDK
├── k8s/                         # Kubernetes manifests
│   ├── base/
│   └── overlays/
│       ├── dev/
│       ├── staging/
│       └── prod/
├── scripts/                     # Dev tooling, seed data, migrations
├── .github/
│   └── workflows/               # CI/CD pipelines
├── docker-compose.yml           # Local development
├── Makefile                     # Common commands
└── README.md
```

---

## 7. Local Development Setup

```bash
# Prerequisites: Docker, Rust, Go, Node.js 20+, Python 3.11+, pnpm

# Clone and setup
git clone <repo>
cd gecko-rummy

# Start infrastructure (Postgres, Redis, Kafka, Elasticsearch)
docker-compose up -d

# Run database migrations
make migrate

# Seed development data (test markets, users)
make seed

# Start all services in dev mode
make dev

# Or start individual services
make dev-trading-engine
make dev-market-service
make dev-web
```

---

## 8. Definition of Done

Every feature must meet before merge:

- [ ] Code reviewed by at least 1 team member
- [ ] Unit tests for business logic (>80% coverage)
- [ ] Integration tests for API endpoints
- [ ] No regressions in existing tests
- [ ] API documentation updated (OpenAPI spec)
- [ ] Database migrations are reversible
- [ ] Feature flag wrapped (for gradual rollout)
- [ ] Logging and metrics instrumented
- [ ] Security review for auth/Scales economy/PII changes
- [ ] Mobile: tested on 3+ device sizes per platform
