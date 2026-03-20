package service

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"go.uber.org/zap"

	"github.com/gecko-rummy/market-service/internal/database"
	"github.com/gecko-rummy/market-service/internal/models"
)

type MarketService struct {
	db     *database.DB
	logger *zap.Logger
}

func NewMarketService(db *database.DB, logger *zap.Logger) *MarketService {
	return &MarketService{db: db, logger: logger}
}

// Markets

func (s *MarketService) ListMarkets(ctx context.Context, params models.MarketListParams) ([]models.Market, error) {
	query := `SELECT id, event_id, slug, question, description, category, market_type,
		status, resolution_source, resolution_data, open_time, close_time,
		resolution_time, settled_time, settled_outcome,
		yes_price, no_price, volume, open_interest, liquidity_score,
		created_by, created_at, updated_at
		FROM markets WHERE 1=1`

	args := []interface{}{}
	argIdx := 1

	if params.Category != nil {
		query += fmt.Sprintf(" AND category = $%d", argIdx)
		args = append(args, string(*params.Category))
		argIdx++
	}

	if params.Status != nil {
		query += fmt.Sprintf(" AND status = $%d", argIdx)
		args = append(args, string(*params.Status))
		argIdx++
	}

	if params.Cursor != nil {
		query += fmt.Sprintf(" AND created_at < $%d", argIdx)
		args = append(args, *params.Cursor)
		argIdx++
	}

	switch params.Sort {
	case "volume":
		query += " ORDER BY volume DESC, created_at DESC"
	case "close_time":
		query += " ORDER BY close_time ASC NULLS LAST, created_at DESC"
	default:
		query += " ORDER BY created_at DESC"
	}

	limit := params.Limit
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	query += fmt.Sprintf(" LIMIT $%d", argIdx)
	args = append(args, limit)

	rows, err := s.db.Pool.Query(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("query markets: %w", err)
	}
	defer rows.Close()

	return scanMarkets(rows)
}

func (s *MarketService) GetMarket(ctx context.Context, id uuid.UUID) (*models.Market, error) {
	query := `SELECT id, event_id, slug, question, description, category, market_type,
		status, resolution_source, resolution_data, open_time, close_time,
		resolution_time, settled_time, settled_outcome,
		yes_price, no_price, volume, open_interest, liquidity_score,
		created_by, created_at, updated_at
		FROM markets WHERE id = $1`

	row := s.db.Pool.QueryRow(ctx, query, id)
	m, err := scanMarket(row)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("get market: %w", err)
	}
	return m, nil
}

func (s *MarketService) CreateMarket(ctx context.Context, req models.CreateMarketRequest, createdBy uuid.UUID) (*models.Market, error) {
	yesPrice := 50
	if req.YesPrice != nil {
		if *req.YesPrice < 1 || *req.YesPrice > 99 {
			return nil, fmt.Errorf("yes_price must be between 1 and 99")
		}
		yesPrice = *req.YesPrice
	}

	marketType := models.MarketTypeBinary
	if req.MarketType != "" {
		marketType = req.MarketType
	}

	status := models.MarketStatusDraft
	if req.Status != "" {
		status = req.Status
	}

	var resolutionData interface{}
	if req.ResolutionData != nil {
		resolutionData = req.ResolutionData
	}

	query := `INSERT INTO markets (
		event_id, slug, question, description, category, market_type,
		status, resolution_source, resolution_data, open_time, close_time,
		yes_price, created_by
	) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
	RETURNING id, event_id, slug, question, description, category, market_type,
		status, resolution_source, resolution_data, open_time, close_time,
		resolution_time, settled_time, settled_outcome,
		yes_price, no_price, volume, open_interest, liquidity_score,
		created_by, created_at, updated_at`

	row := s.db.Pool.QueryRow(ctx, query,
		req.EventID, req.Slug, req.Question, req.Description,
		string(req.Category), string(marketType), string(status),
		req.ResolutionSource, resolutionData, req.OpenTime, req.CloseTime,
		yesPrice, createdBy,
	)

	m, err := scanMarket(row)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			return nil, fmt.Errorf("market with slug '%s' already exists", req.Slug)
		}
		return nil, fmt.Errorf("create market: %w", err)
	}
	return m, nil
}

func (s *MarketService) UpdateMarket(ctx context.Context, id uuid.UUID, req models.UpdateMarketRequest) (*models.Market, error) {
	setClauses := []string{}
	args := []interface{}{}
	argIdx := 1

	if req.Question != nil {
		setClauses = append(setClauses, fmt.Sprintf("question = $%d", argIdx))
		args = append(args, *req.Question)
		argIdx++
	}
	if req.Description != nil {
		setClauses = append(setClauses, fmt.Sprintf("description = $%d", argIdx))
		args = append(args, *req.Description)
		argIdx++
	}
	if req.Status != nil {
		setClauses = append(setClauses, fmt.Sprintf("status = $%d", argIdx))
		args = append(args, string(*req.Status))
		argIdx++
		if *req.Status == models.MarketStatusSettled {
			now := time.Now()
			setClauses = append(setClauses, fmt.Sprintf("settled_time = $%d", argIdx))
			args = append(args, now)
			argIdx++
		}
	}
	if req.ResolutionSource != nil {
		setClauses = append(setClauses, fmt.Sprintf("resolution_source = $%d", argIdx))
		args = append(args, *req.ResolutionSource)
		argIdx++
	}
	if req.ResolutionData != nil {
		setClauses = append(setClauses, fmt.Sprintf("resolution_data = $%d", argIdx))
		args = append(args, req.ResolutionData)
		argIdx++
	}
	if req.OpenTime != nil {
		setClauses = append(setClauses, fmt.Sprintf("open_time = $%d", argIdx))
		args = append(args, *req.OpenTime)
		argIdx++
	}
	if req.CloseTime != nil {
		setClauses = append(setClauses, fmt.Sprintf("close_time = $%d", argIdx))
		args = append(args, *req.CloseTime)
		argIdx++
	}
	if req.YesPrice != nil {
		if *req.YesPrice < 1 || *req.YesPrice > 99 {
			return nil, fmt.Errorf("yes_price must be between 1 and 99")
		}
		setClauses = append(setClauses, fmt.Sprintf("yes_price = $%d", argIdx))
		args = append(args, *req.YesPrice)
		argIdx++
	}
	if req.SettledOutcome != nil {
		setClauses = append(setClauses, fmt.Sprintf("settled_outcome = $%d", argIdx))
		args = append(args, string(*req.SettledOutcome))
		argIdx++
	}

	if len(setClauses) == 0 {
		return s.GetMarket(ctx, id)
	}

	query := fmt.Sprintf(`UPDATE markets SET %s WHERE id = $%d
		RETURNING id, event_id, slug, question, description, category, market_type,
			status, resolution_source, resolution_data, open_time, close_time,
			resolution_time, settled_time, settled_outcome,
			yes_price, no_price, volume, open_interest, liquidity_score,
			created_by, created_at, updated_at`,
		strings.Join(setClauses, ", "), argIdx)

	args = append(args, id)

	row := s.db.Pool.QueryRow(ctx, query, args...)
	m, err := scanMarket(row)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("update market: %w", err)
	}
	return m, nil
}

func (s *MarketService) GetPriceHistory(ctx context.Context, marketID uuid.UUID, params models.PriceHistoryParams) ([]models.PriceHistory, error) {
	interval := "1h"
	validIntervals := map[string]bool{"1m": true, "5m": true, "1h": true, "1d": true}
	if validIntervals[params.Interval] {
		interval = params.Interval
	}

	// Map interval to PostgreSQL interval for bucketing
	pgInterval := map[string]string{
		"1m": "1 minute",
		"5m": "5 minutes",
		"1h": "1 hour",
		"1d": "1 day",
	}

	// If native price_history rows match the interval, return them directly.
	// Otherwise, aggregate from the finest granularity available.
	query := fmt.Sprintf(`
		SELECT market_id,
			date_trunc('hour', bucket) +
				(EXTRACT(EPOCH FROM bucket - date_trunc('hour', bucket))::int /
				EXTRACT(EPOCH FROM interval '%s')::int) * interval '%s' AS bucket,
			(array_agg(open_price ORDER BY bucket ASC))[1] AS open_price,
			MAX(high_price) AS high_price,
			MIN(low_price) AS low_price,
			(array_agg(close_price ORDER BY bucket DESC))[1] AS close_price,
			SUM(volume) AS volume,
			SUM(trade_count) AS trade_count
		FROM price_history
		WHERE market_id = $1
		GROUP BY market_id, 2
		ORDER BY 2 ASC
		LIMIT 500`,
		pgInterval[interval], pgInterval[interval])

	rows, err := s.db.Pool.Query(ctx, query, marketID)
	if err != nil {
		return nil, fmt.Errorf("query price history: %w", err)
	}
	defer rows.Close()

	var result []models.PriceHistory
	for rows.Next() {
		var ph models.PriceHistory
		if err := rows.Scan(
			&ph.MarketID, &ph.Bucket, &ph.OpenPrice, &ph.HighPrice,
			&ph.LowPrice, &ph.ClosePrice, &ph.Volume, &ph.TradeCount,
		); err != nil {
			return nil, fmt.Errorf("scan price history: %w", err)
		}
		result = append(result, ph)
	}

	return result, rows.Err()
}

// Events

func (s *MarketService) ListEvents(ctx context.Context) ([]models.Event, error) {
	query := `SELECT id, slug, title, description, category, image_url, created_at, updated_at
		FROM events ORDER BY created_at DESC LIMIT 100`

	rows, err := s.db.Pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("query events: %w", err)
	}
	defer rows.Close()

	var events []models.Event
	for rows.Next() {
		var e models.Event
		if err := rows.Scan(
			&e.ID, &e.Slug, &e.Title, &e.Description,
			&e.Category, &e.ImageURL, &e.CreatedAt, &e.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan event: %w", err)
		}
		events = append(events, e)
	}
	return events, rows.Err()
}

func (s *MarketService) GetEvent(ctx context.Context, id uuid.UUID) (*models.Event, error) {
	query := `SELECT id, slug, title, description, category, image_url, created_at, updated_at
		FROM events WHERE id = $1`

	var e models.Event
	err := s.db.Pool.QueryRow(ctx, query, id).Scan(
		&e.ID, &e.Slug, &e.Title, &e.Description,
		&e.Category, &e.ImageURL, &e.CreatedAt, &e.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("get event: %w", err)
	}

	// Fetch associated markets
	marketsQuery := `SELECT id, event_id, slug, question, description, category, market_type,
		status, resolution_source, resolution_data, open_time, close_time,
		resolution_time, settled_time, settled_outcome,
		yes_price, no_price, volume, open_interest, liquidity_score,
		created_by, created_at, updated_at
		FROM markets WHERE event_id = $1 ORDER BY created_at ASC`

	rows, err := s.db.Pool.Query(ctx, marketsQuery, id)
	if err != nil {
		return nil, fmt.Errorf("query event markets: %w", err)
	}
	defer rows.Close()

	markets, err := scanMarkets(rows)
	if err != nil {
		return nil, err
	}
	e.Markets = markets

	return &e, nil
}

// Proposals

func (s *MarketService) CreateProposal(ctx context.Context, req models.CreateProposalRequest, userID uuid.UUID) (*models.MarketProposal, error) {
	query := `INSERT INTO market_proposals (
		user_id, question, description, category, resolution_criteria,
		resolution_source, close_time
	) VALUES ($1, $2, $3, $4, $5, $6, $7)
	RETURNING id, user_id, question, description, category, resolution_criteria,
		resolution_source, close_time, upvotes, status, reviewed_by, reviewed_at,
		market_id, created_at`

	var p models.MarketProposal
	err := s.db.Pool.QueryRow(ctx, query,
		userID, req.Question, req.Description, string(req.Category),
		req.ResolutionCriteria, req.ResolutionSource, req.CloseTime,
	).Scan(
		&p.ID, &p.UserID, &p.Question, &p.Description, &p.Category,
		&p.ResolutionCriteria, &p.ResolutionSource, &p.CloseTime,
		&p.Upvotes, &p.Status, &p.ReviewedBy, &p.ReviewedAt,
		&p.MarketID, &p.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("create proposal: %w", err)
	}

	return &p, nil
}

// Scan helpers

func scanMarket(row pgx.Row) (*models.Market, error) {
	var m models.Market
	var resolutionData []byte
	var settledOutcome *string

	err := row.Scan(
		&m.ID, &m.EventID, &m.Slug, &m.Question, &m.Description,
		&m.Category, &m.MarketType, &m.Status,
		&m.ResolutionSource, &resolutionData, &m.OpenTime, &m.CloseTime,
		&m.ResolutionTime, &m.SettledTime, &settledOutcome,
		&m.YesPrice, &m.NoPrice, &m.Volume, &m.OpenInterest, &m.LiquidityScore,
		&m.CreatedBy, &m.CreatedAt, &m.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	if resolutionData != nil {
		m.ResolutionData = json.RawMessage(resolutionData)
	}
	if settledOutcome != nil {
		o := models.SettledOutcome(*settledOutcome)
		m.SettledOutcome = &o
	}

	return &m, nil
}

func scanMarkets(rows pgx.Rows) ([]models.Market, error) {
	var markets []models.Market
	for rows.Next() {
		var m models.Market
		var resolutionData []byte
		var settledOutcome *string

		err := rows.Scan(
			&m.ID, &m.EventID, &m.Slug, &m.Question, &m.Description,
			&m.Category, &m.MarketType, &m.Status,
			&m.ResolutionSource, &resolutionData, &m.OpenTime, &m.CloseTime,
			&m.ResolutionTime, &m.SettledTime, &settledOutcome,
			&m.YesPrice, &m.NoPrice, &m.Volume, &m.OpenInterest, &m.LiquidityScore,
			&m.CreatedBy, &m.CreatedAt, &m.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("scan market: %w", err)
		}

		if resolutionData != nil {
			m.ResolutionData = json.RawMessage(resolutionData)
		}
		if settledOutcome != nil {
			o := models.SettledOutcome(*settledOutcome)
			m.SettledOutcome = &o
		}

		markets = append(markets, m)
	}
	return markets, rows.Err()
}
