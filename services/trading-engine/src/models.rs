use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::fmt;
use uuid::Uuid;

/// Price in Scales (virtual currency). Valid range: 1..=99.
/// A YES contract at price P and a NO contract at price (100-P) always sum to 100.
pub type Price = u32;

/// Quantity of contracts.
pub type Quantity = u64;

pub const MIN_PRICE: Price = 1;
pub const MAX_PRICE: Price = 99;
pub const PRICE_SUM: Price = 100;

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OrderSide {
    Yes,
    No,
}

impl fmt::Display for OrderSide {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            OrderSide::Yes => write!(f, "yes"),
            OrderSide::No => write!(f, "no"),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OrderAction {
    Buy,
    Sell,
}

impl fmt::Display for OrderAction {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            OrderAction::Buy => write!(f, "buy"),
            OrderAction::Sell => write!(f, "sell"),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OrderType {
    Market,
    Limit,
    Stop,
    StopLimit,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OrderStatus {
    Open,
    PartiallyFilled,
    Filled,
    Cancelled,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TimeInForce {
    /// Good till cancelled (default).
    Gtc,
    /// Immediate or cancel — fill what you can, cancel the rest.
    Ioc,
    /// Fill or kill — fill entirely or cancel.
    Fok,
}

impl Default for TimeInForce {
    fn default() -> Self {
        TimeInForce::Gtc
    }
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Order {
    pub id: Uuid,
    pub user_id: Uuid,
    pub market_id: Uuid,
    pub side: OrderSide,
    pub action: OrderAction,
    pub order_type: OrderType,
    pub price: Option<Price>,
    pub quantity: Quantity,
    pub filled_quantity: Quantity,
    pub status: OrderStatus,
    pub time_in_force: TimeInForce,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Order {
    pub fn remaining(&self) -> Quantity {
        self.quantity.saturating_sub(self.filled_quantity)
    }

    /// Effective YES-side price for matching purposes.
    /// A NO buy at price P is equivalent to a YES sell at price (100 - P).
    /// A NO sell at price P is equivalent to a YES buy at price (100 - P).
    pub fn effective_yes_price(&self) -> Option<Price> {
        let p = self.price?;
        match self.side {
            OrderSide::Yes => Some(p),
            OrderSide::No => Some(PRICE_SUM - p),
        }
    }

    /// Returns true if this order is effectively a YES-side bid (buyer).
    pub fn is_effective_bid(&self) -> bool {
        matches!(
            (&self.side, &self.action),
            (OrderSide::Yes, OrderAction::Buy) | (OrderSide::No, OrderAction::Sell)
        )
    }
}

// ---------------------------------------------------------------------------
// Trade
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Trade {
    pub id: Uuid,
    pub market_id: Uuid,
    /// The aggressive (incoming) order.
    pub taker_order_id: Uuid,
    pub taker_user_id: Uuid,
    /// The passive (resting) order.
    pub maker_order_id: Uuid,
    pub maker_user_id: Uuid,
    pub price: Price,
    pub quantity: Quantity,
    /// True if this trade resulted from atomic minting of a YES+NO pair.
    pub is_mint: bool,
    pub executed_at: DateTime<Utc>,
}

// ---------------------------------------------------------------------------
// API request / response types
// ---------------------------------------------------------------------------

#[derive(Debug, Deserialize)]
pub struct PlaceOrderRequest {
    pub user_id: Uuid,
    pub market_id: Uuid,
    pub side: OrderSide,
    pub action: OrderAction,
    pub order_type: OrderType,
    /// Required for limit orders.
    pub price: Option<Price>,
    pub quantity: Quantity,
    #[serde(default)]
    pub time_in_force: TimeInForce,
}

#[derive(Debug, Serialize)]
pub struct PlaceOrderResponse {
    pub order: Order,
    pub trades: Vec<Trade>,
}

#[derive(Debug, Serialize)]
pub struct OrderBookLevel {
    pub price: Price,
    pub quantity: Quantity,
    pub order_count: usize,
}

#[derive(Debug, Serialize)]
pub struct OrderBookSnapshot {
    pub market_id: Uuid,
    pub bids: Vec<OrderBookLevel>,
    pub asks: Vec<OrderBookLevel>,
    pub last_trade_price: Option<Price>,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct OrdersQuery {
    pub user_id: Option<Uuid>,
    pub market_id: Option<Uuid>,
}

#[derive(Debug, Serialize)]
pub struct ErrorResponse {
    pub error: String,
}
