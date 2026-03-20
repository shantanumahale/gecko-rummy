package models

import (
	"time"

	"github.com/google/uuid"
)

type Wallet struct {
	ID                   uuid.UUID  `json:"id" db:"id"`
	UserID               uuid.UUID  `json:"user_id" db:"user_id"`
	AvailableBalance     int64      `json:"available_balance" db:"available_balance"`
	ReservedBalance      int64      `json:"reserved_balance" db:"reserved_balance"`
	TotalBalance         int64      `json:"total_balance" db:"total_balance"`
	LifetimeEarned       int64      `json:"lifetime_earned" db:"lifetime_earned"`
	LifetimeTraded       int64      `json:"lifetime_traded" db:"lifetime_traded"`
	TradesToday          int        `json:"trades_today" db:"trades_today"`
	TradesTodayResetAt   time.Time  `json:"trades_today_reset_at" db:"trades_today_reset_at"`
	LastBankruptcyRefill *time.Time `json:"last_bankruptcy_refill,omitempty" db:"last_bankruptcy_refill"`
	UpdatedAt            time.Time  `json:"updated_at" db:"updated_at"`
}

type Transaction struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	WalletID      uuid.UUID  `json:"wallet_id" db:"wallet_id"`
	Type          string     `json:"type" db:"type"`
	Amount        int64      `json:"amount" db:"amount"`
	BalanceAfter  int64      `json:"balance_after" db:"balance_after"`
	ReferenceID   *uuid.UUID `json:"reference_id,omitempty" db:"reference_id"`
	ReferenceType *string    `json:"reference_type,omitempty" db:"reference_type"`
	Description   *string    `json:"description,omitempty" db:"description"`
	CreatedAt     time.Time  `json:"created_at" db:"created_at"`
}

type DailyBonusLog struct {
	UserID       uuid.UUID `json:"user_id" db:"user_id"`
	Date         string    `json:"date" db:"date"`
	StreakLength int       `json:"streak_length" db:"streak_length"`
	Amount       int64     `json:"amount" db:"amount"`
}

// Request / Response types

type WalletResponse struct {
	ID               uuid.UUID  `json:"id"`
	UserID           uuid.UUID  `json:"user_id"`
	AvailableBalance int64      `json:"available_balance"`
	ReservedBalance  int64      `json:"reserved_balance"`
	TotalBalance     int64      `json:"total_balance"`
	LifetimeEarned   int64      `json:"lifetime_earned"`
	LifetimeTraded   int64      `json:"lifetime_traded"`
	TradesToday      int        `json:"trades_today"`
	TradesRemaining  int        `json:"trades_remaining"`
	CanTrade         bool       `json:"can_trade"`
	BankruptcyEligible bool    `json:"bankruptcy_eligible"`
	UpdatedAt        time.Time  `json:"updated_at"`
}

type ReserveRequest struct {
	UserID  uuid.UUID `json:"user_id" binding:"required"`
	Amount  int64     `json:"amount" binding:"required,gt=0"`
	OrderID uuid.UUID `json:"order_id" binding:"required"`
}

type ReleaseRequest struct {
	UserID  uuid.UUID `json:"user_id" binding:"required"`
	Amount  int64     `json:"amount" binding:"required,gt=0"`
	OrderID uuid.UUID `json:"order_id" binding:"required"`
}

type SettleTradeRequest struct {
	BuyerID  uuid.UUID `json:"buyer_id" binding:"required"`
	SellerID uuid.UUID `json:"seller_id" binding:"required"`
	Price    int64     `json:"price" binding:"required,gt=0"`
	Quantity int64     `json:"quantity" binding:"required,gt=0"`
	TradeID  uuid.UUID `json:"trade_id" binding:"required"`
	MarketID uuid.UUID `json:"market_id" binding:"required"`
}

type DailyBonusResponse struct {
	Amount       int64 `json:"amount"`
	StreakLength int   `json:"streak_length"`
	NewBalance   int64 `json:"new_balance"`
}

type TradeLimitResponse struct {
	TradesToday     int  `json:"trades_today"`
	TradesRemaining int  `json:"trades_remaining"`
	DailyLimit      int  `json:"daily_limit"`
	CanTrade        bool `json:"can_trade"`
}

type TransactionListResponse struct {
	Transactions []Transaction `json:"transactions"`
	Total        int           `json:"total"`
	Page         int           `json:"page"`
	PageSize     int           `json:"page_size"`
}
