package service

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"go.uber.org/zap"

	"github.com/gecko-rummy/scales-wallet-service/internal/models"
)

const (
	DailyTradeLimit       = 1000
	DailyBonusAmount      = 100
	StreakBonusAmount      = 500
	StreakBonusThreshold   = 7
	BankruptcyThreshold   = 100
	BankruptcyRefillAmount = 1000
	BankruptcyCooldownDays = 7
)

var (
	ErrWalletNotFound       = errors.New("wallet not found")
	ErrInsufficientBalance  = errors.New("insufficient available balance")
	ErrDailyBonusClaimed    = errors.New("daily bonus already claimed today")
	ErrTradeLimitReached    = errors.New("daily trade limit reached")
	ErrBankruptcyCooldown   = errors.New("bankruptcy refill already used this week")
	ErrNotEligibleBankruptcy = errors.New("balance too high for bankruptcy protection")
)

type WalletService struct {
	pool   *pgxpool.Pool
	logger *zap.Logger
}

func NewWalletService(pool *pgxpool.Pool, logger *zap.Logger) *WalletService {
	return &WalletService{pool: pool, logger: logger}
}

// GetWallet retrieves the wallet for a user, creating one if it doesn't exist.
func (s *WalletService) GetWallet(ctx context.Context, userID uuid.UUID) (*models.Wallet, error) {
	w, err := s.getWalletByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	// Reset trade counter if past midnight UTC
	if err := s.maybeResetTradeCounter(ctx, w); err != nil {
		s.logger.Warn("failed to reset trade counter", zap.Error(err))
	}

	// Refresh after potential reset
	return s.getWalletByUserID(ctx, userID)
}

func (s *WalletService) getWalletByUserID(ctx context.Context, userID uuid.UUID) (*models.Wallet, error) {
	var w models.Wallet
	err := s.pool.QueryRow(ctx, `
		SELECT id, user_id, available_balance, reserved_balance, total_balance,
		       lifetime_earned, lifetime_traded, trades_today, trades_today_reset_at,
		       last_bankruptcy_refill, updated_at
		FROM wallets WHERE user_id = $1
	`, userID).Scan(
		&w.ID, &w.UserID, &w.AvailableBalance, &w.ReservedBalance, &w.TotalBalance,
		&w.LifetimeEarned, &w.LifetimeTraded, &w.TradesToday, &w.TradesTodayResetAt,
		&w.LastBankruptcyRefill, &w.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrWalletNotFound
		}
		return nil, fmt.Errorf("query wallet: %w", err)
	}
	return &w, nil
}

func (s *WalletService) maybeResetTradeCounter(ctx context.Context, w *models.Wallet) error {
	now := time.Now().UTC()
	resetAt := w.TradesTodayResetAt.UTC()

	// Check if we've passed midnight UTC since last reset
	todayMidnight := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	if resetAt.Before(todayMidnight) && w.TradesToday > 0 {
		_, err := s.pool.Exec(ctx, `
			UPDATE wallets SET trades_today = 0, trades_today_reset_at = $1
			WHERE id = $2
		`, now, w.ID)
		return err
	}
	return nil
}

// ClaimDailyBonus awards the daily login bonus and tracks streaks.
func (s *WalletService) ClaimDailyBonus(ctx context.Context, userID uuid.UUID) (*models.DailyBonusResponse, error) {
	w, err := s.GetWallet(ctx, userID)
	if err != nil {
		return nil, err
	}

	today := time.Now().UTC().Format("2006-01-02")
	yesterday := time.Now().UTC().AddDate(0, 0, -1).Format("2006-01-02")

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	// Check if already claimed today
	var exists bool
	err = tx.QueryRow(ctx, `
		SELECT EXISTS(SELECT 1 FROM daily_bonus_log WHERE user_id = $1 AND date = $2)
	`, userID, today).Scan(&exists)
	if err != nil {
		return nil, fmt.Errorf("check bonus: %w", err)
	}
	if exists {
		return nil, ErrDailyBonusClaimed
	}

	// Calculate streak
	var prevStreak int
	err = tx.QueryRow(ctx, `
		SELECT COALESCE(
			(SELECT streak_length FROM daily_bonus_log WHERE user_id = $1 AND date = $2),
			0
		)
	`, userID, yesterday).Scan(&prevStreak)
	if err != nil {
		return nil, fmt.Errorf("check streak: %w", err)
	}

	streak := prevStreak + 1
	amount := int64(DailyBonusAmount)
	txType := "daily_bonus"

	// Award streak bonus at threshold
	if streak%StreakBonusThreshold == 0 {
		amount = int64(StreakBonusAmount)
		txType = "streak_bonus"
	}

	// Insert daily bonus log
	_, err = tx.Exec(ctx, `
		INSERT INTO daily_bonus_log (user_id, date, streak_length, amount)
		VALUES ($1, $2, $3, $4)
	`, userID, today, streak, amount)
	if err != nil {
		return nil, fmt.Errorf("insert bonus log: %w", err)
	}

	// Credit wallet
	newBalance := w.AvailableBalance + amount
	_, err = tx.Exec(ctx, `
		UPDATE wallets
		SET available_balance = available_balance + $1,
		    total_balance = total_balance + $1,
		    lifetime_earned = lifetime_earned + $1
		WHERE id = $2
	`, amount, w.ID)
	if err != nil {
		return nil, fmt.Errorf("credit wallet: %w", err)
	}

	// Record transaction
	desc := fmt.Sprintf("Daily login bonus (day %d)", streak)
	_, err = tx.Exec(ctx, `
		INSERT INTO transactions (wallet_id, type, amount, balance_after, description)
		VALUES ($1, $2, $3, $4, $5)
	`, w.ID, txType, amount, newBalance, desc)
	if err != nil {
		return nil, fmt.Errorf("insert transaction: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit: %w", err)
	}

	return &models.DailyBonusResponse{
		Amount:       amount,
		StreakLength: streak,
		NewBalance:   newBalance,
	}, nil
}

// CheckTradeLimit returns trade limit info for a user.
func (s *WalletService) CheckTradeLimit(ctx context.Context, userID uuid.UUID) (*models.TradeLimitResponse, error) {
	w, err := s.GetWallet(ctx, userID)
	if err != nil {
		return nil, err
	}

	remaining := DailyTradeLimit - w.TradesToday
	if remaining < 0 {
		remaining = 0
	}

	return &models.TradeLimitResponse{
		TradesToday:     w.TradesToday,
		TradesRemaining: remaining,
		DailyLimit:      DailyTradeLimit,
		CanTrade:        remaining > 0,
	}, nil
}

// Reserve moves Scales from available to reserved for an order.
func (s *WalletService) Reserve(ctx context.Context, req models.ReserveRequest) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var w models.Wallet
	err = tx.QueryRow(ctx, `
		SELECT id, available_balance, total_balance
		FROM wallets WHERE user_id = $1 FOR UPDATE
	`, req.UserID).Scan(&w.ID, &w.AvailableBalance, &w.TotalBalance)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrWalletNotFound
		}
		return fmt.Errorf("lock wallet: %w", err)
	}

	if w.AvailableBalance < req.Amount {
		return ErrInsufficientBalance
	}

	_, err = tx.Exec(ctx, `
		UPDATE wallets
		SET available_balance = available_balance - $1,
		    reserved_balance = reserved_balance + $1
		WHERE id = $2
	`, req.Amount, w.ID)
	if err != nil {
		return fmt.Errorf("reserve: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}

// Release moves Scales from reserved back to available (e.g. cancelled order).
func (s *WalletService) Release(ctx context.Context, req models.ReleaseRequest) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var walletID uuid.UUID
	err = tx.QueryRow(ctx, `
		SELECT id FROM wallets WHERE user_id = $1 FOR UPDATE
	`, req.UserID).Scan(&walletID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrWalletNotFound
		}
		return fmt.Errorf("lock wallet: %w", err)
	}

	_, err = tx.Exec(ctx, `
		UPDATE wallets
		SET available_balance = available_balance + $1,
		    reserved_balance = reserved_balance - $1
		WHERE id = $2
	`, req.Amount, walletID)
	if err != nil {
		return fmt.Errorf("release: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}

// SettleTrade debits the buyer's reserved balance and credits the seller.
func (s *WalletService) SettleTrade(ctx context.Context, req models.SettleTradeRequest) error {
	totalCost := req.Price * req.Quantity

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	// Lock both wallets (order by user_id to prevent deadlocks)
	var buyerWallet, sellerWallet struct {
		ID               uuid.UUID
		AvailableBalance int64
		ReservedBalance  int64
		TotalBalance     int64
	}

	err = tx.QueryRow(ctx, `
		SELECT id, available_balance, reserved_balance, total_balance
		FROM wallets WHERE user_id = $1 FOR UPDATE
	`, req.BuyerID).Scan(&buyerWallet.ID, &buyerWallet.AvailableBalance, &buyerWallet.ReservedBalance, &buyerWallet.TotalBalance)
	if err != nil {
		return fmt.Errorf("lock buyer wallet: %w", err)
	}

	err = tx.QueryRow(ctx, `
		SELECT id, available_balance, reserved_balance, total_balance
		FROM wallets WHERE user_id = $1 FOR UPDATE
	`, req.SellerID).Scan(&sellerWallet.ID, &sellerWallet.AvailableBalance, &sellerWallet.ReservedBalance, &sellerWallet.TotalBalance)
	if err != nil {
		return fmt.Errorf("lock seller wallet: %w", err)
	}

	// Debit buyer: reduce reserved and total
	buyerNewTotal := buyerWallet.TotalBalance - totalCost
	_, err = tx.Exec(ctx, `
		UPDATE wallets
		SET reserved_balance = reserved_balance - $1,
		    total_balance = total_balance - $1,
		    lifetime_traded = lifetime_traded + $1,
		    trades_today = trades_today + 1
		WHERE id = $2
	`, totalCost, buyerWallet.ID)
	if err != nil {
		return fmt.Errorf("debit buyer: %w", err)
	}

	// Credit seller: increase available and total
	sellerNewTotal := sellerWallet.TotalBalance + totalCost
	_, err = tx.Exec(ctx, `
		UPDATE wallets
		SET available_balance = available_balance + $1,
		    total_balance = total_balance + $1,
		    lifetime_earned = lifetime_earned + $1,
		    lifetime_traded = lifetime_traded + $1,
		    trades_today = trades_today + 1
		WHERE id = $2
	`, totalCost, sellerWallet.ID)
	if err != nil {
		return fmt.Errorf("credit seller: %w", err)
	}

	// Record transactions
	tradeID := req.TradeID
	refType := "trade"
	buyerDesc := fmt.Sprintf("Trade debit: %d shares @ %d SC in market %s", req.Quantity, req.Price, req.MarketID)
	sellerDesc := fmt.Sprintf("Trade credit: %d shares @ %d SC in market %s", req.Quantity, req.Price, req.MarketID)

	_, err = tx.Exec(ctx, `
		INSERT INTO transactions (wallet_id, type, amount, balance_after, reference_id, reference_type, description)
		VALUES ($1, 'trade_debit', $2, $3, $4, $5, $6)
	`, buyerWallet.ID, -totalCost, buyerNewTotal, tradeID, refType, buyerDesc)
	if err != nil {
		return fmt.Errorf("insert buyer tx: %w", err)
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO transactions (wallet_id, type, amount, balance_after, reference_id, reference_type, description)
		VALUES ($1, 'trade_credit', $2, $3, $4, $5, $6)
	`, sellerWallet.ID, totalCost, sellerNewTotal, tradeID, refType, sellerDesc)
	if err != nil {
		return fmt.Errorf("insert seller tx: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit: %w", err)
	}

	// Check bankruptcy protection asynchronously for buyer
	go func() {
		bgCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := s.CheckBankruptcyProtection(bgCtx, req.BuyerID); err != nil {
			s.logger.Warn("bankruptcy check failed", zap.Error(err), zap.String("user_id", req.BuyerID.String()))
		}
	}()

	return nil
}

// CheckBankruptcyProtection auto-refills if balance drops below threshold.
func (s *WalletService) CheckBankruptcyProtection(ctx context.Context, userID uuid.UUID) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var w models.Wallet
	err = tx.QueryRow(ctx, `
		SELECT id, available_balance, total_balance, last_bankruptcy_refill
		FROM wallets WHERE user_id = $1 FOR UPDATE
	`, userID).Scan(&w.ID, &w.AvailableBalance, &w.TotalBalance, &w.LastBankruptcyRefill)
	if err != nil {
		return fmt.Errorf("lock wallet: %w", err)
	}

	if w.TotalBalance >= BankruptcyThreshold {
		return nil // Not eligible
	}

	// Check cooldown
	if w.LastBankruptcyRefill != nil {
		cooldownEnd := w.LastBankruptcyRefill.AddDate(0, 0, BankruptcyCooldownDays)
		if time.Now().UTC().Before(cooldownEnd) {
			return nil // Still in cooldown, silently skip
		}
	}

	refillAmount := int64(BankruptcyRefillAmount) - w.TotalBalance
	now := time.Now().UTC()

	_, err = tx.Exec(ctx, `
		UPDATE wallets
		SET available_balance = available_balance + $1,
		    total_balance = total_balance + $1,
		    lifetime_earned = lifetime_earned + $1,
		    last_bankruptcy_refill = $2
		WHERE id = $3
	`, refillAmount, now, w.ID)
	if err != nil {
		return fmt.Errorf("refill: %w", err)
	}

	newBalance := w.TotalBalance + refillAmount
	desc := fmt.Sprintf("Bankruptcy protection refill to %d SC", BankruptcyRefillAmount)
	_, err = tx.Exec(ctx, `
		INSERT INTO transactions (wallet_id, type, amount, balance_after, description)
		VALUES ($1, 'bankruptcy_refill', $2, $3, $4)
	`, w.ID, refillAmount, newBalance, desc)
	if err != nil {
		return fmt.Errorf("insert tx: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit: %w", err)
	}

	s.logger.Info("bankruptcy protection triggered",
		zap.String("user_id", userID.String()),
		zap.Int64("refill_amount", refillAmount),
	)
	return nil
}

// IsBankruptcyEligible checks if a user could receive bankruptcy protection.
func (s *WalletService) IsBankruptcyEligible(w *models.Wallet) bool {
	if w.TotalBalance >= BankruptcyThreshold {
		return false
	}
	if w.LastBankruptcyRefill != nil {
		cooldownEnd := w.LastBankruptcyRefill.AddDate(0, 0, BankruptcyCooldownDays)
		if time.Now().UTC().Before(cooldownEnd) {
			return false
		}
	}
	return true
}

// GetTransactions returns paginated transaction history for a wallet.
func (s *WalletService) GetTransactions(ctx context.Context, userID uuid.UUID, page, pageSize int) (*models.TransactionListResponse, error) {
	w, err := s.getWalletByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 20
	}
	offset := (page - 1) * pageSize

	var total int
	err = s.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM transactions WHERE wallet_id = $1
	`, w.ID).Scan(&total)
	if err != nil {
		return nil, fmt.Errorf("count transactions: %w", err)
	}

	rows, err := s.pool.Query(ctx, `
		SELECT id, wallet_id, type, amount, balance_after, reference_id, reference_type, description, created_at
		FROM transactions
		WHERE wallet_id = $1
		ORDER BY created_at DESC
		LIMIT $2 OFFSET $3
	`, w.ID, pageSize, offset)
	if err != nil {
		return nil, fmt.Errorf("query transactions: %w", err)
	}
	defer rows.Close()

	var txns []models.Transaction
	for rows.Next() {
		var t models.Transaction
		if err := rows.Scan(
			&t.ID, &t.WalletID, &t.Type, &t.Amount, &t.BalanceAfter,
			&t.ReferenceID, &t.ReferenceType, &t.Description, &t.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan transaction: %w", err)
		}
		txns = append(txns, t)
	}

	if txns == nil {
		txns = []models.Transaction{}
	}

	return &models.TransactionListResponse{
		Transactions: txns,
		Total:        total,
		Page:         page,
		PageSize:     pageSize,
	}, nil
}
