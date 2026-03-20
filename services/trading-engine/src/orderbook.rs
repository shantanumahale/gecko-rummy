use crate::models::*;
use chrono::{DateTime, Utc};
use std::collections::{BTreeMap, VecDeque};
use uuid::Uuid;

/// A single price level in the book – a FIFO queue of order IDs.
#[derive(Debug, Clone, Default)]
pub struct PriceLevel {
    pub orders: VecDeque<Uuid>,
    pub total_quantity: Quantity,
}

/// In-memory order book for one market.
///
/// Internally everything is normalised to the YES side:
///   - "bids" = effective YES buyers  (YES buy  or NO sell)
///   - "asks" = effective YES sellers  (YES sell or NO buy)
///
/// Bids are stored highest-price-first (descending key = `100 - price` trick is
/// not needed because we iterate from the back of the BTreeMap).
/// Asks are stored lowest-price-first (ascending BTreeMap).
#[derive(Debug, Clone)]
pub struct OrderBook {
    pub market_id: Uuid,
    /// YES-side bids keyed by effective YES price (higher = better bid).
    pub bids: BTreeMap<Price, PriceLevel>,
    /// YES-side asks keyed by effective YES price (lower = better ask).
    pub asks: BTreeMap<Price, PriceLevel>,
    /// All live orders by id.
    pub orders: std::collections::HashMap<Uuid, Order>,
    /// Recent trades for this market.
    pub trades: Vec<Trade>,
    /// Last trade price (effective YES price).
    pub last_trade_price: Option<Price>,
    /// Circuit breaker state.
    pub circuit_breaker: CircuitBreaker,
}

// ---------------------------------------------------------------------------
// Circuit breaker
// ---------------------------------------------------------------------------

#[derive(Debug, Clone)]
pub struct CircuitBreaker {
    /// Recent trade prices with timestamps, used to detect fast moves.
    price_window: VecDeque<(DateTime<Utc>, Price)>,
    pub halted: bool,
}

impl Default for CircuitBreaker {
    fn default() -> Self {
        Self {
            price_window: VecDeque::new(),
            halted: false,
        }
    }
}

impl CircuitBreaker {
    const WINDOW_SECS: i64 = 60;
    const MAX_MOVE_PCT: f64 = 30.0;

    /// Record a trade price and check whether the breaker should trip.
    pub fn record_and_check(&mut self, price: Price, now: DateTime<Utc>) -> bool {
        // Prune old entries.
        let cutoff = now - chrono::Duration::seconds(Self::WINDOW_SECS);
        while self
            .price_window
            .front()
            .map_or(false, |(t, _)| *t < cutoff)
        {
            self.price_window.pop_front();
        }
        self.price_window.push_back((now, price));

        if self.price_window.len() < 2 {
            return false;
        }

        let first_price = self.price_window.front().unwrap().1 as f64;
        let last_price = price as f64;
        let move_pct = ((last_price - first_price) / first_price).abs() * 100.0;

        if move_pct > Self::MAX_MOVE_PCT {
            self.halted = true;
            tracing::warn!(
                "Circuit breaker TRIPPED: price moved {move_pct:.1}% in {}s window",
                Self::WINDOW_SECS
            );
            return true;
        }
        false
    }

    pub fn reset(&mut self) {
        self.halted = false;
        self.price_window.clear();
    }
}

// ---------------------------------------------------------------------------
// OrderBook implementation
// ---------------------------------------------------------------------------

impl OrderBook {
    pub fn new(market_id: Uuid) -> Self {
        Self {
            market_id,
            bids: BTreeMap::new(),
            asks: BTreeMap::new(),
            orders: std::collections::HashMap::new(),
            trades: Vec::new(),
            last_trade_price: None,
            circuit_breaker: CircuitBreaker::default(),
        }
    }

    // ---- helpers ----

    fn add_to_book(&mut self, order: &Order) {
        let price = order
            .effective_yes_price()
            .expect("limit order must have price");
        let side_book = if order.is_effective_bid() {
            &mut self.bids
        } else {
            &mut self.asks
        };
        let level = side_book.entry(price).or_default();
        level.orders.push_back(order.id);
        level.total_quantity += order.remaining();
    }

    fn remove_from_book(&mut self, order: &Order) {
        let price = match order.effective_yes_price() {
            Some(p) => p,
            None => return,
        };
        let side_book = if order.is_effective_bid() {
            &mut self.bids
        } else {
            &mut self.asks
        };
        if let Some(level) = side_book.get_mut(&price) {
            level.orders.retain(|id| *id != order.id);
            level.total_quantity = level.total_quantity.saturating_sub(order.remaining());
            if level.orders.is_empty() {
                side_book.remove(&price);
            }
        }
    }

    /// Best bid (highest effective YES price among bids).
    pub fn best_bid(&self) -> Option<Price> {
        self.bids.keys().next_back().copied()
    }

    /// Best ask (lowest effective YES price among asks).
    pub fn best_ask(&self) -> Option<Price> {
        self.asks.keys().next().copied()
    }

    // ---- public API ----

    /// Cancel an order by ID. Returns the cancelled order if found.
    pub fn cancel_order(&mut self, order_id: Uuid) -> Option<Order> {
        let mut order = self.orders.remove(&order_id)?;
        if order.status == OrderStatus::Filled || order.status == OrderStatus::Cancelled {
            // Already terminal – put it back and return None.
            self.orders.insert(order_id, order);
            return None;
        }
        self.remove_from_book(&order);
        order.status = OrderStatus::Cancelled;
        order.updated_at = Utc::now();
        Some(order)
    }

    /// Build an OrderBookSnapshot with at most `levels` price levels per side.
    pub fn snapshot(&self, levels: usize) -> OrderBookSnapshot {
        let bids: Vec<OrderBookLevel> = self
            .bids
            .iter()
            .rev() // highest first
            .take(levels)
            .map(|(&price, level)| OrderBookLevel {
                price,
                quantity: level.total_quantity,
                order_count: level.orders.len(),
            })
            .collect();

        let asks: Vec<OrderBookLevel> = self
            .asks
            .iter()
            .take(levels)
            .map(|(&price, level)| OrderBookLevel {
                price,
                quantity: level.total_quantity,
                order_count: level.orders.len(),
            })
            .collect();

        OrderBookSnapshot {
            market_id: self.market_id,
            bids,
            asks,
            last_trade_price: self.last_trade_price,
            timestamp: Utc::now(),
        }
    }
}
