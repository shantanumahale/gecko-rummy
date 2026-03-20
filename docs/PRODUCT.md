# Gecko Rummy - Product Documentation

## 1. Vision

Gecko Rummy is a virtual-currency prediction market that makes trading on real-world outcomes accessible, intelligent, and fun. Where Kalshi and Polymarket deal in real money with regulatory friction and crypto wallets, Gecko Rummy removes all barriers with **Scales** -- a virtual currency that lets anyone start predicting immediately. Combined with AI-powered intelligence tools, it's the most accessible and smartest prediction platform available.

**One-liner:** The prediction market for everyone -- trade with Scales, compete with brains.

### What are Scales?
**Scales** are Gecko Rummy's virtual currency (named after gecko scales -- and the act of weighing probabilities). Every contract, trade, and payout is denominated in Scales. They have no real-money value and cannot be withdrawn or converted to cash. Scales exist purely to fuel the prediction game.

| Mechanic | Details |
|----------|---------|
| **Starting Balance** | Every new user receives **10,000 Scales** on signup |
| **Daily Trade Limit** | Up to **1,000 trades per day** (resets at midnight UTC) |
| **Referral Bonus** | Invite a friend: **both get 2,500 Scales** when the referee makes their first trade |
| **Daily Login Bonus** | 100 Scales for logging in each day, 500 Scales for a 7-day streak |
| **Achievement Rewards** | Earn Scales for milestones: first trade, first win, 10-trade streak, category completion |
| **Leaderboard Prizes** | Top 10 monthly traders receive 5,000-25,000 Scales |
| **Bankruptcy Protection** | If balance drops below 100 Scales, auto-refill to 1,000 Scales (once per week) |

The balance is designed to be generous enough that a thoughtful trader will never run out, but scarce enough that reckless betting carries consequences (lower leaderboard rank, depleted bankroll).

---

## 2. Target Users

### Primary Personas

| Persona | Description | Needs |
|---------|-------------|-------|
| **Informed Trader** | Follows news/politics/sports closely, wants to prove their knowledge | Fast execution, deep order books, real-time data, leaderboard visibility |
| **Casual Predictor** | Curious about events, wants a stake in outcomes | Simple UX, guided onboarding, generous starting Scales, mobile-first |
| **Data-Driven Trader** | Quant/analyst type, builds models, trades systematically | API access, historical data, programmatic trading, webhooks |
| **Competitive Player** | Treats prediction like a game, wants to top leaderboards | Achievements, streaks, leaderboard prizes, social bragging rights |
| **News Junkie** | Consumes information voraciously, trades based on breaking news | AI news feed, push alerts on relevant developments, fast market creation |

### Geographic Focus
- **Phase 1:** Global launch (no regulatory barriers -- virtual currency only, no KYC required)
- **Phase 2:** Localized experiences (language, regional markets, local news feeds)

---

## 3. Market Categories

### Core Categories (Launch)
| Category | Examples | Resolution Sources |
|----------|----------|-------------------|
| **Politics** | Elections, legislation, appointments, policy decisions | Official government sources, AP/Reuters calls |
| **Sports** | Game outcomes, player stats, season totals, awards | Official league data feeds (ESPN, Sportradar) |
| **Economics** | GDP, CPI, unemployment, Fed rate decisions | FRED, BLS, Federal Reserve publications |
| **Crypto** | BTC/ETH price targets, protocol upgrades, ETF approvals | CoinGecko, blockchain data, SEC filings |
| **Climate & Weather** | Temperature records, hurricane landfalls, wildfire acreage | NOAA, NASA, NWS official data |
| **Technology** | Product launches, company milestones, AI benchmarks | Official company announcements, verified sources |

### Expansion Categories (Post-Launch)
| Category | Examples |
|----------|----------|
| **Culture & Entertainment** | Box office, awards, streaming records |
| **Science & Health** | FDA approvals, clinical trials, space missions |
| **Geopolitics** | Conflicts, treaties, UN votes, sanctions |
| **Companies** | Earnings beats/misses, IPOs, M&A, CEO changes |
| **World Events** | Papal visits, Olympics host cities, UN resolutions |

---

## 4. Market Types

### 4.1 Binary Markets (Yes/No)
The foundational market type. A single question with two outcomes.

```
Market:   "Will the Fed cut rates at the June 2026 FOMC meeting?"
YES:      62 Scales (62% implied probability)
NO:       38 Scales (38% implied probability)
Settles:  YES = 100 Scales | NO = 0 Scales
```

- Price reflects implied probability (1-99 Scales)
- 1 YES + 1 NO always = 100 Scales
- Minimum tick size: 1 Scale

### 4.2 Multi-Outcome Markets
Grouped binary markets for mutually exclusive outcomes within a single event.

```
Event:    "Who will win the 2028 Presidential Election?"
Markets:  [Candidate A: 35 SC] [Candidate B: 28 SC] [Candidate C: 15 SC] [Other: 22 SC]
Rule:     Sum of all YES prices converges toward 100 Scales
```

- Each candidate has an independent YES/NO order book
- Arbitrage bots keep sum near $1.00

### 4.3 Ranged Markets
Outcomes defined by numerical ranges.

```
Event:    "US GDP Growth Q2 2026"
Markets:  [Under 1%: 10 SC] [1-2%: 25 SC] [2-3%: 40 SC] [Over 3%: 25 SC]
```

- Ranges are mutually exclusive and collectively exhaustive
- Useful for economic indicators, sports totals, price targets

### 4.4 Conditional Markets
Markets contingent on another event's outcome.

```
Condition:  "IF the Fed cuts rates in June..."
Market:     "Will S&P 500 close above 6000 by July 31?"
```

- Only activates if condition is met
- Voided (refunded) if condition is not met

### 4.5 Combo Markets (Parlays)
Bundle multiple independent market positions into a single contract.

```
Combo:  "Lakers win tonight AND BTC above $100K by Friday"
Price:  Calculated from component probabilities with correlation adjustment
```

- Higher payout, lower probability
- Settled only when all component markets resolve
- Correlation discount applied to prevent mispricing

---

## 5. Trading Mechanics

### 5.1 Order Book (CLOB)
Gecko Rummy uses a Central Limit Order Book as the primary matching engine.

**Order Types:**
| Type | Behavior |
|------|----------|
| **Market Order** | Executes immediately at best available price |
| **Limit Order** | Rests on book until filled or cancelled |
| **Stop Order** | Converts to market order when trigger price is hit |
| **Stop-Limit** | Converts to limit order when trigger price is hit |

**Time-in-Force:**
- **GTC** (Good Til Cancelled) - default
- **IOC** (Immediate or Cancel) - fill what you can, cancel the rest
- **FOK** (Fill or Kill) - fill entirely or cancel entirely

**Order Book Mechanics:**
- Atomic minting: when a YES buy matches a NO buy at complementary prices, 100 Scales are collected and contracts are minted
- Price-time priority: best price first, then earliest order
- 10-level depth visible in UI, full depth via API

### 5.2 AMM Backstop (Thin Markets)
For markets with low organic liquidity, an automated market maker provides baseline liquidity.

- Constant-product AMM seeded by the platform
- Automatically disabled when order book spread tightens below threshold (e.g., 5 cents)
- Ensures every market is tradeable from launch
- AMM quotes are visible on the order book as resting orders

### 5.3 Trading Economy

**No Trading Fees.** Since Scales are virtual, there are no fees on trades. This keeps the UX clean and encourages active participation.

**Daily Trade Limit:** 1,000 trades per day per user (resets midnight UTC). This prevents bot abuse while being generous enough for any human trader.

**Contract Pricing:**
- Contracts priced in whole Scales (1-99 SC)
- 1 YES contract + 1 NO contract always costs 100 Scales
- Winning contracts pay out 100 Scales; losing contracts pay 0

**Trader Tiers (based on cumulative accuracy + volume):**
| Tier | Requirement | Perks |
|------|-------------|-------|
| **Gecko** | New user | 10,000 SC starting balance, 1,000 trades/day |
| **Chameleon** | 100+ trades, 55%+ accuracy | +500 SC monthly bonus, profile badge |
| **Komodo** | 500+ trades, 58%+ accuracy | +1,500 SC monthly bonus, market creation access, priority Gecko Chat |
| **Dragon** | 2,000+ trades, 60%+ accuracy | +5,000 SC monthly bonus, exclusive markets, custom profile flair |

---

## 6. Resolution & Settlement

### 6.1 Resolution Framework
Markets resolve through a tiered system prioritizing speed and accuracy.

**Tier 1 - Automated Resolution (Target: <5 minutes)**
- Data-feed driven: official APIs (FRED, NOAA, Sportradar, CoinGecko)
- Pre-configured resolution sources defined at market creation
- Automatic settlement when data feed confirms outcome
- Used for: sports scores, economic data releases, crypto prices, weather data

**Tier 2 - Editorial Resolution (Target: <2 hours)**
- Gecko Rummy resolution committee reviews evidence
- Used for: political events, company announcements, subjective outcomes
- Sources: official statements, AP/Reuters calls, government publications
- Requires 2-of-3 committee member agreement

**Tier 3 - Community Dispute (Target: <48 hours)**
- Any user can dispute a Tier 1 or Tier 2 resolution by staking 500 Scales as a bond
- Escalates to community arbitration panel (randomly selected Dragon/Komodo-tier users)
- Panel votes with hidden ballots, majority wins
- Frivolous disputes forfeit the bond; successful disputes refund it + 200 SC reward
- Similar to UMA's oracle model but with reputation-weighted voting

### 6.2 Settlement
- Settlement occurs within 1 hour of final resolution
- Winning contracts credit 100 Scales per contract
- Losing contracts settle at 0 Scales
- Scales available for trading immediately after settlement

### 6.3 Edge Cases
| Scenario | Handling |
|----------|----------|
| Event cancelled | Market voided, all positions refunded at entry price |
| Ambiguous outcome | Escalate to Tier 3, extend resolution deadline |
| Source disagreement | Use primary source; secondary sources for validation only |
| Market manipulation detected | Freeze market, investigate, void if confirmed |

---

## 7. AI News Intelligence (Gecko Brain)

The core differentiator. An AI-powered news and research layer integrated directly into the trading experience.

### 7.1 News Aggregation Pipeline
**Data Sources:**
| Source | Type | Update Frequency |
|--------|------|-----------------|
| NewsData.io | Global news articles | Real-time |
| The Guardian API | Quality journalism | Real-time |
| Google News RSS | Broad coverage | ~15 min |
| FRED | Economic indicators | On release |
| CoinGecko | Crypto prices & news | Real-time |
| NOAA / NWS | Weather data | Hourly |
| OpenFEC | Election/campaign finance | Daily |
| The Odds API | Sports odds movement | Real-time |
| Twitter/X firehose | Social signals | Real-time |
| Reddit API | Community sentiment | Hourly |

### 7.2 AI Processing Pipeline

```
Raw Article
  --> Entity Extraction (spaCy NER)
    --> Market Matching (Sentence Transformers semantic similarity)
      --> Sentiment Analysis (FinBERT / VADER ensemble)
        --> Impact Scoring (custom model: sentiment * relevance * source authority)
          --> Summary Generation (LLM - concise 2-3 sentence summary)
            --> Push to matched markets + user feeds
```

### 7.3 User-Facing Features

**Market News Tab:**
Every market page has a dedicated "News" tab showing:
- AI-curated articles ranked by relevance and recency
- Sentiment indicator (Bullish YES / Bearish YES / Neutral) per article
- Impact score (1-10) predicting likelihood of price movement
- One-click expand for AI-generated summary
- Link to full source article

**Gecko Briefing (Daily AI Digest):**
- Personalized daily email/push notification
- Covers user's active positions and watchlist
- Key developments, sentiment shifts, upcoming catalysts
- "Markets to Watch" section highlighting high-volume or high-movement markets

**Smart Alerts:**
- "Breaking news relevant to your position in [Market X]"
- Triggered when impact score exceeds threshold for a user's open position
- Configurable sensitivity (Low / Medium / High / Critical only)

**Market Consensus vs News Sentiment:**
- Visual gauge showing divergence between market price (crowd prediction) and AI news sentiment
- When market price and news sentiment diverge significantly, highlight as potential opportunity
- Historical accuracy tracking of this divergence signal

**AI Research Assistant (Gecko Chat):**
- Conversational AI that can answer questions about any market
- "What are the key arguments for and against this outcome?"
- "Summarize the latest developments for this market"
- "What similar historical events can inform this prediction?"
- Powered by LLM with RAG over ingested news corpus + market data

---

## 8. Social & Community Features

### 8.1 Trader Profiles
- Public profile with trade history, P&L, accuracy rate, and category expertise
- Privacy controls: fully public, stats-only, or private
- Verified badge for notable public figures

### 8.2 Leaderboards
| Leaderboard | Metric | Reset |
|-------------|--------|-------|
| Top Traders (All-Time) | Total profit | Never |
| Top Traders (Monthly) | Monthly profit | Monthly |
| Best Accuracy | Win rate (min 50 trades) | Rolling 90 days |
| Category Expert | Profit within category | Rolling 90 days |
| Rising Stars | Profit (accounts < 90 days old) | Rolling |

### 8.3 Social Trading
- **Follow**: Get activity feed of traders you follow
- **Copy Trading**: Mirror a trader's positions automatically with configurable limits (max per trade, max total exposure)
- **Share**: One-click share position or market to Twitter/X, Discord, or direct link with embedded card preview
- **Comments**: Threaded discussion on each market page (upvote/downvote, mod tools)

### 8.4 Market Creation (Community)
- Users with Komodo+ tier can propose new markets
- Proposals require: question, resolution criteria, resolution source, category, expiration
- Community upvotes determine priority for editorial review
- Approved markets go live within 24 hours
- Creator gets recognition badge + 500 SC bonus if market reaches 100+ trades

---

## 9. User Experience

### 9.1 Onboarding Flow
```
1. Sign Up (email, Google, or Apple -- 30 seconds)
2. Choose Display Name + Avatar
3. Receive 10,000 Scales (celebrated with animation)
4. Pick 3+ interest categories (Politics, Sports, Crypto, etc.)
5. Guided Tutorial: make your first prediction (interactive walkthrough)
6. Land on personalized "For You" feed
```

No KYC, no ID verification, no payment setup. From download to first trade in under 2 minutes.

### 9.2 Key Screens

**Home Feed:**
- Trending markets (by volume and price movement)
- Personalized "For You" feed based on category interests and trading history
- AI News Briefing card at top
- Quick-trade cards (swipe right = YES, swipe left = NO for mobile)

**Market Detail:**
- Price chart (line, candlestick, depth chart toggles)
- Order book (10-level depth, bid/ask visualization)
- Trade panel (buy YES / buy NO, order type selector, quantity, estimated cost)
- Tabs: News (AI-curated) | Comments | Related Markets | Resolution Info
- Key stats: volume, open interest, time to resolution, liquidity score

**Portfolio:**
- Open positions with real-time P&L
- Position detail: entry price, current price, quantity, unrealized P&L, time held
- Closed positions / trade history
- Performance analytics: accuracy rate, profit by category, risk metrics
- Achievement showcase and tier progress

**Explore:**
- Browse by category with filtering and sorting
- Search with autocomplete and fuzzy matching
- "Ending Soon" - markets close to resolution
- "Just Launched" - new markets
- "Big Movers" - largest price changes in last 24h
- "High Conviction" - markets with prices near 0 or 100

**Notifications Center:**
- Smart alerts (news-triggered)
- Position alerts (price movement, approaching resolution)
- Social alerts (followed trader activity, comment replies)
- System alerts (settlement, Scales earned, tier upgrades)

### 9.3 Platform Support
| Platform | Priority | Approach |
|----------|----------|----------|
| iOS | P0 | Native (Swift/SwiftUI) |
| Android | P0 | Native (Kotlin/Jetpack Compose) |
| Web | P0 | React SPA (responsive) |
| API | P0 | REST + WebSocket + FIX |
| Desktop (macOS/Windows) | P2 | Electron wrapper or PWA |

### 9.4 Accessibility
- WCAG 2.1 AA compliance
- Screen reader compatible
- High-contrast mode
- Keyboard navigation for all trading actions
- Minimum touch target 44x44pt on mobile

---

## 10. Competitive Positioning

### Where We Beat Kalshi
| Dimension | Kalshi | Gecko Rummy |
|-----------|--------|-------------|
| Barrier to entry | Real money, KYC, bank account required | Email signup, instant 10K Scales, trading in 2 minutes |
| News intelligence | None (basic event descriptions) | AI-curated news feed, sentiment analysis, smart alerts, research assistant |
| Fees | 7% taker / 1.75% maker (at midpoint) | Zero fees (virtual currency) |
| Social features | Minimal | Full social layer (profiles, follow, copy trade, leaderboards, achievements) |
| Gamification | None | Tiers, streaks, achievements, daily bonuses, leaderboard prizes |
| Market creation | Platform-only | Community proposals with editorial review |
| Geographic reach | US only (CFTC regulated) | Global from day one (no regulatory barriers) |

### Where We Beat Polymarket
| Dimension | Polymarket | Gecko Rummy |
|-----------|------------|-------------|
| Onboarding | Requires crypto wallet + USDC + blockchain knowledge | Email signup, zero crypto knowledge needed |
| Cost to start | Must buy USDC with real money | Free -- 10,000 Scales on signup |
| News integration | Perplexity partnership (basic) | Deep AI pipeline with sentiment, impact scoring, and research assistant |
| Resolution | UMA oracle (slow, 48h disputes) | Tiered: automated (5min) / editorial (2h) / community (48h) |
| Engagement loop | Trade-focused only | Achievements, daily bonuses, streaks, tier progression, social competition |
| Risk | Real financial risk deters casual users | Zero financial risk encourages experimentation and learning |

### Where Both Beat Us (Gaps to Close)
| Dimension | Risk | Mitigation |
|-----------|------|------------|
| Skin in the game | Real money creates stronger engagement signal | Scales scarcity + tier system + leaderboard competition creates meaningful stakes |
| Liquidity quality | Real-money markets attract serious price discovery | AMM backstop + generous Scales supply ensures active markets |
| Brand / Trust | Established brands with real financial backing | Focus on UX quality, AI differentiation, viral growth mechanics |
| Data credibility | Real-money prices are taken seriously as predictions | Build credibility through accuracy tracking and media partnerships |

---

## 11. Monetization

Since Gecko Rummy uses virtual currency, revenue comes from engagement-driven models:

| Revenue Stream | Description |
|----------------|-------------|
| **Premium Tier (Gecko Pro)** | $9.99/mo: advanced analytics, priority Gecko Chat, exclusive markets, custom profile flair, 2x daily login bonus |
| **Sponsored Markets** | Brands/media/organizations pay to create featured markets (e.g., a studio sponsors "Will [Movie] hit $1B box office?") |
| **Data Licensing** | Sell aggregate prediction data (crowd probabilities, sentiment trends) to media outlets, research firms, and analytics companies |
| **API Access Tiers** | Free (100 req/min), Pro ($29/mo, 1K req/min), Enterprise (custom) |
| **Advertising** | Tasteful, non-intrusive display ads on market pages and news feed (free-tier users only) |
| **White-Label Licensing** | License the prediction engine to enterprises for internal forecasting (corporate strategy, sales forecasting) |
| **Scales Packs (Cosmetic)** | Purchase cosmetic items with real money: custom avatars, profile themes, animated badges (not additional Scales -- no pay-to-win) |

---

## 12. Trust & Safety

### Content Policy
- No markets on individual health/death outcomes
- No markets that incentivize harmful actions
- No markets on minor children
- Editorial review for all sensitive topics

### Market Integrity
- Surveillance system monitoring for wash trading, spoofing, multi-accounting
- Position limits per user per market (scaled by tier)
- Circuit breakers: halt trading if price moves >30% in 1 minute
- Bot detection and rate limiting (1,000 trades/day cap helps here)
- Referral fraud detection (prevent self-referral Scales farming)

### Responsible Usage
- Cool-down period option (self-exclude for N days)
- Optional daily trade limit reduction (self-imposed)
- Educational content on probability and prediction thinking
- Clear messaging: "This is not gambling. No real money is at stake."
