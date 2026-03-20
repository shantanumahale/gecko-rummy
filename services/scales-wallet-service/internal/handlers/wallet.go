package handlers

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"github.com/gecko-rummy/scales-wallet-service/internal/models"
	"github.com/gecko-rummy/scales-wallet-service/internal/service"
)

type WalletHandler struct {
	svc    *service.WalletService
	logger *zap.Logger
}

func NewWalletHandler(svc *service.WalletService, logger *zap.Logger) *WalletHandler {
	return &WalletHandler{svc: svc, logger: logger}
}

// GetBalance returns the current wallet balance for the authenticated user.
func (h *WalletHandler) GetBalance(c *gin.Context) {
	userID := c.MustGet("userId").(uuid.UUID)

	w, err := h.svc.GetWallet(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, service.ErrWalletNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"error": gin.H{"code": "WALLET_NOT_FOUND", "message": "No wallet found for this user"},
			})
			return
		}
		h.logger.Error("get wallet failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to retrieve wallet"},
		})
		return
	}

	remaining := service.DailyTradeLimit - w.TradesToday
	if remaining < 0 {
		remaining = 0
	}

	c.JSON(http.StatusOK, gin.H{
		"data": models.WalletResponse{
			ID:                 w.ID,
			UserID:             w.UserID,
			AvailableBalance:   w.AvailableBalance,
			ReservedBalance:    w.ReservedBalance,
			TotalBalance:       w.TotalBalance,
			LifetimeEarned:     w.LifetimeEarned,
			LifetimeTraded:     w.LifetimeTraded,
			TradesToday:        w.TradesToday,
			TradesRemaining:    remaining,
			CanTrade:           remaining > 0,
			BankruptcyEligible: h.svc.IsBankruptcyEligible(w),
			UpdatedAt:          w.UpdatedAt,
		},
	})
}

// ClaimDailyBonus awards the daily login bonus.
func (h *WalletHandler) ClaimDailyBonus(c *gin.Context) {
	userID := c.MustGet("userId").(uuid.UUID)

	resp, err := h.svc.ClaimDailyBonus(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, service.ErrWalletNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"error": gin.H{"code": "WALLET_NOT_FOUND", "message": "No wallet found for this user"},
			})
			return
		}
		if errors.Is(err, service.ErrDailyBonusClaimed) {
			c.JSON(http.StatusConflict, gin.H{
				"error": gin.H{"code": "BONUS_ALREADY_CLAIMED", "message": "Daily bonus already claimed today"},
			})
			return
		}
		h.logger.Error("claim daily bonus failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to claim daily bonus"},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": resp})
}

// GetTransactions returns paginated transaction history.
func (h *WalletHandler) GetTransactions(c *gin.Context) {
	userID := c.MustGet("userId").(uuid.UUID)

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))

	resp, err := h.svc.GetTransactions(c.Request.Context(), userID, page, pageSize)
	if err != nil {
		if errors.Is(err, service.ErrWalletNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"error": gin.H{"code": "WALLET_NOT_FOUND", "message": "No wallet found for this user"},
			})
			return
		}
		h.logger.Error("get transactions failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to retrieve transactions"},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": resp})
}

// Reserve reserves Scales for an order (internal service call).
func (h *WalletHandler) Reserve(c *gin.Context) {
	var req models.ReserveRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": gin.H{"code": "INVALID_REQUEST", "message": err.Error()},
		})
		return
	}

	if err := h.svc.Reserve(c.Request.Context(), req); err != nil {
		if errors.Is(err, service.ErrWalletNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"error": gin.H{"code": "WALLET_NOT_FOUND", "message": "No wallet found for this user"},
			})
			return
		}
		if errors.Is(err, service.ErrInsufficientBalance) {
			c.JSON(http.StatusUnprocessableEntity, gin.H{
				"error": gin.H{"code": "INSUFFICIENT_BALANCE", "message": "Not enough available Scales"},
			})
			return
		}
		h.logger.Error("reserve failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to reserve Scales"},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"success": true}})
}

// Release releases reserved Scales back to available (internal service call).
func (h *WalletHandler) Release(c *gin.Context) {
	var req models.ReleaseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": gin.H{"code": "INVALID_REQUEST", "message": err.Error()},
		})
		return
	}

	if err := h.svc.Release(c.Request.Context(), req); err != nil {
		if errors.Is(err, service.ErrWalletNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"error": gin.H{"code": "WALLET_NOT_FOUND", "message": "No wallet found for this user"},
			})
			return
		}
		h.logger.Error("release failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to release Scales"},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"success": true}})
}

// SettleTrade handles trade settlement between buyer and seller (internal service call).
func (h *WalletHandler) SettleTrade(c *gin.Context) {
	var req models.SettleTradeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": gin.H{"code": "INVALID_REQUEST", "message": err.Error()},
		})
		return
	}

	if err := h.svc.SettleTrade(c.Request.Context(), req); err != nil {
		h.logger.Error("settle trade failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to settle trade"},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"success": true}})
}

// CheckTradeLimit returns trade limit info for the authenticated user.
func (h *WalletHandler) CheckTradeLimit(c *gin.Context) {
	userID := c.MustGet("userId").(uuid.UUID)

	resp, err := h.svc.CheckTradeLimit(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, service.ErrWalletNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"error": gin.H{"code": "WALLET_NOT_FOUND", "message": "No wallet found for this user"},
			})
			return
		}
		h.logger.Error("check trade limit failed", zap.Error(err))
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": gin.H{"code": "INTERNAL_ERROR", "message": "Failed to check trade limit"},
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": resp})
}
