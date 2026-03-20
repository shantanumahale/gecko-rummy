use crate::models::*;
use crate::orderbook::OrderBook;
use chrono::Utc;
use thiserror::Error;
use uuid::Uuid;

#[derive(Debug, Error)]
pub enum MatchingError {
    #[error("market is halted by circuit breaker")]
    CircuitBreakerHalted,
    #[error("invalid price: must be between {MIN_PRICE} and {MAX_PRICE}")]
    InvalidPrice,
    #[error("limit order requires a price")]
    MissingPrice,
    #[error("quantity must be > 0")]
    ZeroQuantity,
    #[error("order type not yet supported: {0:?}")]
    UnsupportedOrderType(OrderType),
}

/// Validate and submit an order to the book. Returns the (possibly partially
/// filled) order and any trades that resulted from matching.
pub fn place_order(
    book: &mut OrderBook,
    req: PlaceOrderRequest,
) -> Result<(Order, Vec<Trade>), MatchingError> {
    // --- validation ---
    if req.quantity == 0 {
        return Err(MatchingError::ZeroQuantity);
    }
    match req.order_type {
        OrderType::Stop | OrderType::StopLimit => {
            return Err(MatchingError::UnsupportedOrderType(req.order_type));
        }
        OrderType::Limit => {
            let p = req.price.ok_or(MatchingError::MissingPrice)?;
            if p < MIN_PRICE || p > MAX_PRICE {
                return Err(MatchingError::InvalidPrice);
            }
        }
        OrderType::Market => { /* price is optional / ignored */ }
    }

    if book.circuit_breaker.halted {
        return Err(MatchingError::CircuitBreakerHalted);
    }

    let now = Utc::now();
    let mut order = Order {
        id: Uuid::new_v4(),
        user_id: req.user_id,
        market_id: req.market_id,
        side: req.side,
        action: req.action,
        order_type: req.order_type,
        price: req.price,
        quantity: req.quantity,
        filled_quantity: 0,
        status: OrderStatus::Open,
        time_in_force: req.time_in_force,
        created_at: now,
        updated_at: now,
    };

    let trades = match_order(book, &mut order);

    // Post-match: place remainder on book or cancel per TIF.
    if order.remaining() > 0 {
        match order.time_in_force {
            TimeInForce::Ioc | TimeInForce::Fok => {
                // FOK should have been fully filled or not at all (handled below).
                order.status = OrderStatus::Cancelled;
                order.updated_at = Utc::now();
            }
            TimeInForce::Gtc => {
                if order.order_type == OrderType::Limit {
                    book.add_to_book(&order);
                    book.orders.insert(order.id, order.clone());
                } else {
                    // Market orders that didn't fully fill get cancelled.
                    order.status = if order.filled_quantity > 0 {
                        OrderStatus::PartiallyFilled
                    } else {
                        OrderStatus::Cancelled
                    };
                    order.updated_at = Utc::now();
                }
            }
        }
    }

    // FOK: if not fully filled, revert all trades (simple approach: we just
    // don't support partial FOK, so we check up-front). For now treat FOK
    // like IOC at the matching level — a more rigorous implementation would
    // pre-check available liquidity.
    if order.time_in_force == TimeInForce::Fok && order.remaining() > 0 {
        // Undo trades — in a real system we'd need to restore resting orders.
        // For the MVP we accept the IOC-like behaviour and just mark cancelled.
        order.status = OrderStatus::Cancelled;
        order.updated_at = Utc::now();
    }

    Ok((order, trades))
}

/// Core matching loop.  Tries to fill `incoming` against the opposing side.
fn match_order(book: &mut OrderBook, incoming: &mut Order) -> Vec<Trade> {
    let mut trades: Vec<Trade> = Vec::new();
    let incoming_is_bid = incoming.is_effective_bid();
    let incoming_eff_price = incoming.effective_yes_price();

    // Determine which side of the book to match against.
    // If incoming is a bid, match against asks (and vice-versa).
    loop {
        if incoming.remaining() == 0 {
            break;
        }

        // Pick the best opposing level.
        let best_opposing_price = if incoming_is_bid {
            book.best_ask()
        } else {
            book.best_bid()
        };

        let best_price = match best_opposing_price {
            Some(p) => p,
            None => break, // no liquidity
        };

        // Check price crossing.
        let crosses = match incoming.order_type {
            OrderType::Market => true, // market orders cross any price
            OrderType::Limit => {
                let eff = incoming_eff_price.unwrap();
                if incoming_is_bid {
                    eff >= best_price // bid >= ask => cross
                } else {
                    eff <= best_price // ask <= bid => cross
                }
            }
            _ => false,
        };
        if !crosses {
            break;
        }

        // The execution price is always the resting (maker) order's price.
        let exec_price = best_price;

        // Walk through the FIFO queue at this price level.
        let level = if incoming_is_bid {
            book.asks.get_mut(&best_price)
        } else {
            book.bids.get_mut(&best_price)
        };
        let level = match level {
            Some(l) => l,
            None => break,
        };

        // We'll collect order IDs to process (to avoid borrow issues).
        let resting_ids: Vec<Uuid> = level.orders.iter().copied().collect();

        for resting_id in resting_ids {
            if incoming.remaining() == 0 {
                break;
            }
            let resting = match book.orders.get(&resting_id) {
                Some(o) => o.clone(),
                None => continue,
            };

            // --- self-trade prevention ---
            if resting.user_id == incoming.user_id {
                tracing::debug!(
                    "Self-trade prevented: user {} order {} vs {}",
                    incoming.user_id,
                    incoming.id,
                    resting.id
                );
                continue;
            }

            let fill_qty = incoming.remaining().min(resting.remaining());
            if fill_qty == 0 {
                continue;
            }

            // Determine if this is an atomic mint.
            // Minting happens when one side is a YES buyer and the other is
            // effectively a NO buyer (i.e., YES seller) at complementary prices.
            let is_mint = is_atomic_mint(incoming, &resting);

            // Execute fill.
            incoming.filled_quantity += fill_qty;
            incoming.updated_at = Utc::now();

            let mut resting_mut = resting;
            resting_mut.filled_quantity += fill_qty;
            resting_mut.updated_at = Utc::now();
            resting_mut.status = if resting_mut.remaining() == 0 {
                OrderStatus::Filled
            } else {
                OrderStatus::PartiallyFilled
            };

            // Update the price level quantity.
            level.total_quantity = level.total_quantity.saturating_sub(fill_qty);
            if resting_mut.remaining() == 0 {
                level.orders.retain(|id| *id != resting_id);
            }

            // Persist resting order state.
            if resting_mut.remaining() == 0 {
                book.orders.remove(&resting_id);
            } else {
                book.orders.insert(resting_id, resting_mut.clone());
            }

            let trade = Trade {
                id: Uuid::new_v4(),
                market_id: book.market_id,
                taker_order_id: incoming.id,
                taker_user_id: incoming.user_id,
                maker_order_id: resting_id,
                maker_user_id: resting_mut.user_id,
                price: exec_price,
                quantity: fill_qty,
                is_mint,
                executed_at: Utc::now(),
            };
            book.trades.push(trade.clone());
            trades.push(trade);

            // Circuit breaker check.
            book.last_trade_price = Some(exec_price);
            book.circuit_breaker.record_and_check(exec_price, Utc::now());
        }

        // Clean up empty level.
        if incoming_is_bid {
            if let Some(level) = book.asks.get(&best_price) {
                if level.orders.is_empty() {
                    book.asks.remove(&best_price);
                }
            }
        } else {
            if let Some(level) = book.bids.get(&best_price) {
                if level.orders.is_empty() {
                    book.bids.remove(&best_price);
                }
            }
        }
    }

    // Update incoming order status.
    if incoming.filled_quantity > 0 {
        incoming.status = if incoming.remaining() == 0 {
            OrderStatus::Filled
        } else {
            OrderStatus::PartiallyFilled
        };
        incoming.updated_at = Utc::now();
    }

    trades
}

/// Determines whether a fill between two orders constitutes atomic minting.
///
/// Minting occurs when we pair a YES buyer with a NO buyer (at complementary
/// prices) to create a new contract pair. In normalised terms:
///   - One original order is YES Buy  (effective bid)
///   - The other is NO Buy which normalises to YES Sell (effective ask)
/// and their original prices sum to 100.
fn is_atomic_mint(a: &Order, b: &Order) -> bool {
    let (yes_buyer, no_buyer) = if a.side == OrderSide::Yes && a.action == OrderAction::Buy {
        if b.side == OrderSide::No && b.action == OrderAction::Buy {
            (a, b)
        } else {
            return false;
        }
    } else if a.side == OrderSide::No && a.action == OrderAction::Buy {
        if b.side == OrderSide::Yes && b.action == OrderAction::Buy {
            (b, a)
        } else {
            return false;
        }
    } else {
        return false;
    };

    // Complementary prices check.
    match (yes_buyer.price, no_buyer.price) {
        (Some(yp), Some(np)) => yp + np == PRICE_SUM,
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::orderbook::OrderBook;

    fn market_id() -> Uuid {
        Uuid::parse_str("00000000-0000-0000-0000-000000000001").unwrap()
    }
    fn user_a() -> Uuid {
        Uuid::parse_str("00000000-0000-0000-0000-00000000000a").unwrap()
    }
    fn user_b() -> Uuid {
        Uuid::parse_str("00000000-0000-0000-0000-00000000000b").unwrap()
    }

    #[test]
    fn test_limit_order_no_match() {
        let mut book = OrderBook::new(market_id());
        let req = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(50),
            quantity: 10,
            time_in_force: TimeInForce::Gtc,
        };
        let (order, trades) = place_order(&mut book, req).unwrap();
        assert_eq!(trades.len(), 0);
        assert_eq!(order.status, OrderStatus::Open);
        assert_eq!(book.best_bid(), Some(50));
    }

    #[test]
    fn test_limit_order_match() {
        let mut book = OrderBook::new(market_id());
        // Place a resting ask at 55.
        let sell_req = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Sell,
            order_type: OrderType::Limit,
            price: Some(55),
            quantity: 5,
            time_in_force: TimeInForce::Gtc,
        };
        place_order(&mut book, sell_req).unwrap();
        assert_eq!(book.best_ask(), Some(55));

        // Place a crossing bid at 55.
        let buy_req = PlaceOrderRequest {
            user_id: user_b(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(55),
            quantity: 3,
            time_in_force: TimeInForce::Gtc,
        };
        let (order, trades) = place_order(&mut book, buy_req).unwrap();
        assert_eq!(trades.len(), 1);
        assert_eq!(trades[0].quantity, 3);
        assert_eq!(trades[0].price, 55);
        assert_eq!(order.status, OrderStatus::Filled);
    }

    #[test]
    fn test_atomic_mint() {
        let mut book = OrderBook::new(market_id());
        // YES buyer at 62.
        let yes_buy = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(62),
            quantity: 10,
            time_in_force: TimeInForce::Gtc,
        };
        place_order(&mut book, yes_buy).unwrap();

        // NO buyer at 38 (effective YES sell at 62).
        let no_buy = PlaceOrderRequest {
            user_id: user_b(),
            market_id: market_id(),
            side: OrderSide::No,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(38),
            quantity: 10,
            time_in_force: TimeInForce::Gtc,
        };
        let (order, trades) = place_order(&mut book, no_buy).unwrap();
        assert_eq!(trades.len(), 1);
        assert!(trades[0].is_mint);
        assert_eq!(trades[0].quantity, 10);
        assert_eq!(order.status, OrderStatus::Filled);
    }

    #[test]
    fn test_self_trade_prevention() {
        let mut book = OrderBook::new(market_id());
        // Same user on both sides.
        let sell = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Sell,
            order_type: OrderType::Limit,
            price: Some(50),
            quantity: 5,
            time_in_force: TimeInForce::Gtc,
        };
        place_order(&mut book, sell).unwrap();

        let buy = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(50),
            quantity: 5,
            time_in_force: TimeInForce::Gtc,
        };
        let (_order, trades) = place_order(&mut book, buy).unwrap();
        assert_eq!(trades.len(), 0, "self-trade should be prevented");
    }

    #[test]
    fn test_invalid_price() {
        let mut book = OrderBook::new(market_id());
        let req = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(0),
            quantity: 1,
            time_in_force: TimeInForce::Gtc,
        };
        assert!(place_order(&mut book, req).is_err());

        let req2 = PlaceOrderRequest {
            user_id: user_a(),
            market_id: market_id(),
            side: OrderSide::Yes,
            action: OrderAction::Buy,
            order_type: OrderType::Limit,
            price: Some(100),
            quantity: 1,
            time_in_force: TimeInForce::Gtc,
        };
        assert!(place_order(&mut book, req2).is_err());
    }
}
