package models

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// Enums

type MarketStatus string

const (
	MarketStatusDraft     MarketStatus = "draft"
	MarketStatusActive    MarketStatus = "active"
	MarketStatusClosed    MarketStatus = "closed"
	MarketStatusResolving MarketStatus = "resolving"
	MarketStatusDisputed  MarketStatus = "disputed"
	MarketStatusSettled   MarketStatus = "settled"
	MarketStatusVoided    MarketStatus = "voided"
)

type MarketCategory string

const (
	CategoryPolitics    MarketCategory = "politics"
	CategorySports      MarketCategory = "sports"
	CategoryEconomics   MarketCategory = "economics"
	CategoryCrypto      MarketCategory = "crypto"
	CategoryClimate     MarketCategory = "climate"
	CategoryTech        MarketCategory = "tech"
	CategoryCulture     MarketCategory = "culture"
	CategoryScience     MarketCategory = "science"
	CategoryGeopolitics MarketCategory = "geopolitics"
	CategoryCompanies   MarketCategory = "companies"
)

type MarketType string

const (
	MarketTypeBinary       MarketType = "binary"
	MarketTypeMultiOutcome MarketType = "multi_outcome"
	MarketTypeRanged       MarketType = "ranged"
	MarketTypeConditional  MarketType = "conditional"
	MarketTypeCombo        MarketType = "combo"
)

type SettledOutcome string

const (
	OutcomeYes    SettledOutcome = "yes"
	OutcomeNo     SettledOutcome = "no"
	OutcomeVoided SettledOutcome = "voided"
)

// Models

type Event struct {
	ID          uuid.UUID      `json:"id" db:"id"`
	Slug        string         `json:"slug" db:"slug"`
	Title       string         `json:"title" db:"title"`
	Description *string        `json:"description,omitempty" db:"description"`
	Category    MarketCategory `json:"category" db:"category"`
	ImageURL    *string        `json:"image_url,omitempty" db:"image_url"`
	CreatedAt   time.Time      `json:"created_at" db:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at" db:"updated_at"`
	Markets     []Market       `json:"markets,omitempty"`
}

type Market struct {
	ID               uuid.UUID        `json:"id" db:"id"`
	EventID          *uuid.UUID       `json:"event_id,omitempty" db:"event_id"`
	Slug             string           `json:"slug" db:"slug"`
	Question         string           `json:"question" db:"question"`
	Description      *string          `json:"description,omitempty" db:"description"`
	Category         MarketCategory   `json:"category" db:"category"`
	MarketType       MarketType       `json:"market_type" db:"market_type"`
	Status           MarketStatus     `json:"status" db:"status"`
	ResolutionSource *string          `json:"resolution_source,omitempty" db:"resolution_source"`
	ResolutionData   json.RawMessage  `json:"resolution_data,omitempty" db:"resolution_data"`
	OpenTime         *time.Time       `json:"open_time,omitempty" db:"open_time"`
	CloseTime        *time.Time       `json:"close_time,omitempty" db:"close_time"`
	ResolutionTime   *time.Time       `json:"resolution_time,omitempty" db:"resolution_time"`
	SettledTime      *time.Time       `json:"settled_time,omitempty" db:"settled_time"`
	SettledOutcome   *SettledOutcome   `json:"settled_outcome,omitempty" db:"settled_outcome"`
	YesPrice         int              `json:"yes_price" db:"yes_price"`
	NoPrice          int              `json:"no_price" db:"no_price"`
	Volume           int64            `json:"volume" db:"volume"`
	OpenInterest     int64            `json:"open_interest" db:"open_interest"`
	LiquidityScore   float64          `json:"liquidity_score" db:"liquidity_score"`
	CreatedBy        *uuid.UUID       `json:"created_by,omitempty" db:"created_by"`
	CreatedAt        time.Time        `json:"created_at" db:"created_at"`
	UpdatedAt        time.Time        `json:"updated_at" db:"updated_at"`
}

type MarketProposal struct {
	ID                 uuid.UUID      `json:"id" db:"id"`
	UserID             uuid.UUID      `json:"user_id" db:"user_id"`
	Question           string         `json:"question" db:"question"`
	Description        *string        `json:"description,omitempty" db:"description"`
	Category           MarketCategory `json:"category" db:"category"`
	ResolutionCriteria string         `json:"resolution_criteria" db:"resolution_criteria"`
	ResolutionSource   string         `json:"resolution_source" db:"resolution_source"`
	CloseTime          time.Time      `json:"close_time" db:"close_time"`
	Upvotes            int            `json:"upvotes" db:"upvotes"`
	Status             string         `json:"status" db:"status"`
	ReviewedBy         *uuid.UUID     `json:"reviewed_by,omitempty" db:"reviewed_by"`
	ReviewedAt         *time.Time     `json:"reviewed_at,omitempty" db:"reviewed_at"`
	MarketID           *uuid.UUID     `json:"market_id,omitempty" db:"market_id"`
	CreatedAt          time.Time      `json:"created_at" db:"created_at"`
}

type PriceHistory struct {
	MarketID   uuid.UUID `json:"market_id" db:"market_id"`
	Bucket     time.Time `json:"bucket" db:"bucket"`
	OpenPrice  int       `json:"open_price" db:"open_price"`
	HighPrice  int       `json:"high_price" db:"high_price"`
	LowPrice   int       `json:"low_price" db:"low_price"`
	ClosePrice int       `json:"close_price" db:"close_price"`
	Volume     int64     `json:"volume" db:"volume"`
	TradeCount int       `json:"trade_count" db:"trade_count"`
}

// Request / Response types

type CreateMarketRequest struct {
	EventID          *uuid.UUID      `json:"event_id"`
	Slug             string          `json:"slug" binding:"required"`
	Question         string          `json:"question" binding:"required"`
	Description      *string         `json:"description"`
	Category         MarketCategory  `json:"category" binding:"required"`
	MarketType       MarketType      `json:"market_type"`
	Status           MarketStatus    `json:"status"`
	ResolutionSource *string         `json:"resolution_source"`
	ResolutionData   json.RawMessage `json:"resolution_data"`
	OpenTime         *time.Time      `json:"open_time"`
	CloseTime        *time.Time      `json:"close_time"`
	YesPrice         *int            `json:"yes_price"`
}

type UpdateMarketRequest struct {
	Question         *string         `json:"question"`
	Description      *string         `json:"description"`
	Status           *MarketStatus   `json:"status"`
	ResolutionSource *string         `json:"resolution_source"`
	ResolutionData   json.RawMessage `json:"resolution_data"`
	OpenTime         *time.Time      `json:"open_time"`
	CloseTime        *time.Time      `json:"close_time"`
	YesPrice         *int            `json:"yes_price"`
	SettledOutcome   *SettledOutcome  `json:"settled_outcome"`
}

type CreateProposalRequest struct {
	Question           string         `json:"question" binding:"required"`
	Description        *string        `json:"description"`
	Category           MarketCategory `json:"category" binding:"required"`
	ResolutionCriteria string         `json:"resolution_criteria" binding:"required"`
	ResolutionSource   string         `json:"resolution_source" binding:"required"`
	CloseTime          time.Time      `json:"close_time" binding:"required"`
}

type MarketListParams struct {
	Category *MarketCategory
	Status   *MarketStatus
	Sort     string // volume, created, close_time
	Limit    int
	Cursor   *time.Time
}

type PriceHistoryParams struct {
	Interval string // 1m, 5m, 1h, 1d
}

// API response wrappers

type APIResponse struct {
	Data interface{} `json:"data,omitempty"`
}

type APIError struct {
	Error ErrorDetail `json:"error"`
}

type ErrorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// JWT claims

type JWTClaims struct {
	UserID string `json:"userId"`
	Role   string `json:"role"`
	Tier   string `json:"tier"`
}
