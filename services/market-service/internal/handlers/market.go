package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"github.com/gecko-rummy/market-service/internal/middleware"
	"github.com/gecko-rummy/market-service/internal/models"
	"github.com/gecko-rummy/market-service/internal/service"
)

type MarketHandler struct {
	svc    *service.MarketService
	logger *zap.Logger
}

func NewMarketHandler(svc *service.MarketService, logger *zap.Logger) *MarketHandler {
	return &MarketHandler{svc: svc, logger: logger}
}

func (h *MarketHandler) ListMarkets(c *gin.Context) {
	params := models.MarketListParams{}

	if cat := c.Query("category"); cat != "" {
		category := models.MarketCategory(cat)
		params.Category = &category
	}

	if st := c.Query("status"); st != "" {
		status := models.MarketStatus(st)
		params.Status = &status
	}

	params.Sort = c.DefaultQuery("sort", "created")

	if lim := c.Query("limit"); lim != "" {
		if v, err := strconv.Atoi(lim); err == nil {
			params.Limit = v
		}
	}

	if cur := c.Query("cursor"); cur != "" {
		if t, err := time.Parse(time.RFC3339, cur); err == nil {
			params.Cursor = &t
		}
	}

	markets, err := h.svc.ListMarkets(c.Request.Context(), params)
	if err != nil {
		h.logger.Error("Failed to list markets", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.APIError{
			Error: models.ErrorDetail{Code: "INTERNAL_ERROR", Message: "Failed to list markets"},
		})
		return
	}

	if markets == nil {
		markets = []models.Market{}
	}

	c.JSON(http.StatusOK, models.APIResponse{Data: markets})
}

func (h *MarketHandler) GetMarket(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "INVALID_ID", Message: "Invalid market ID format"},
		})
		return
	}

	market, err := h.svc.GetMarket(c.Request.Context(), id)
	if err != nil {
		h.logger.Error("Failed to get market", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.APIError{
			Error: models.ErrorDetail{Code: "INTERNAL_ERROR", Message: "Failed to get market"},
		})
		return
	}

	if market == nil {
		c.JSON(http.StatusNotFound, models.APIError{
			Error: models.ErrorDetail{Code: "NOT_FOUND", Message: "Market not found"},
		})
		return
	}

	c.JSON(http.StatusOK, models.APIResponse{Data: market})
}

func (h *MarketHandler) GetPriceHistory(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "INVALID_ID", Message: "Invalid market ID format"},
		})
		return
	}

	params := models.PriceHistoryParams{
		Interval: c.DefaultQuery("interval", "1h"),
	}

	history, err := h.svc.GetPriceHistory(c.Request.Context(), id, params)
	if err != nil {
		h.logger.Error("Failed to get price history", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.APIError{
			Error: models.ErrorDetail{Code: "INTERNAL_ERROR", Message: "Failed to get price history"},
		})
		return
	}

	if history == nil {
		history = []models.PriceHistory{}
	}

	c.JSON(http.StatusOK, models.APIResponse{Data: history})
}

func (h *MarketHandler) CreateMarket(c *gin.Context) {
	var req models.CreateMarketRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "VALIDATION_ERROR", Message: err.Error()},
		})
		return
	}

	userIDStr, _ := c.Get(middleware.ContextKeyUserID)
	createdBy, err := uuid.Parse(userIDStr.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "INVALID_USER", Message: "Invalid user ID in token"},
		})
		return
	}

	market, err := h.svc.CreateMarket(c.Request.Context(), req, createdBy)
	if err != nil {
		h.logger.Error("Failed to create market", zap.Error(err))
		code := "INTERNAL_ERROR"
		status := http.StatusInternalServerError
		msg := "Failed to create market"

		if errMsg := err.Error(); len(errMsg) > 0 {
			if contains(errMsg, "already exists") {
				code = "DUPLICATE"
				status = http.StatusConflict
				msg = err.Error()
			} else if contains(errMsg, "yes_price must be") {
				code = "VALIDATION_ERROR"
				status = http.StatusBadRequest
				msg = err.Error()
			}
		}

		c.JSON(status, models.APIError{
			Error: models.ErrorDetail{Code: code, Message: msg},
		})
		return
	}

	c.JSON(http.StatusCreated, models.APIResponse{Data: market})
}

func (h *MarketHandler) UpdateMarket(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "INVALID_ID", Message: "Invalid market ID format"},
		})
		return
	}

	var req models.UpdateMarketRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "VALIDATION_ERROR", Message: err.Error()},
		})
		return
	}

	market, err := h.svc.UpdateMarket(c.Request.Context(), id, req)
	if err != nil {
		h.logger.Error("Failed to update market", zap.Error(err))
		code := "INTERNAL_ERROR"
		status := http.StatusInternalServerError
		msg := "Failed to update market"

		if contains(err.Error(), "yes_price must be") {
			code = "VALIDATION_ERROR"
			status = http.StatusBadRequest
			msg = err.Error()
		}

		c.JSON(status, models.APIError{
			Error: models.ErrorDetail{Code: code, Message: msg},
		})
		return
	}

	if market == nil {
		c.JSON(http.StatusNotFound, models.APIError{
			Error: models.ErrorDetail{Code: "NOT_FOUND", Message: "Market not found"},
		})
		return
	}

	c.JSON(http.StatusOK, models.APIResponse{Data: market})
}

func (h *MarketHandler) CreateProposal(c *gin.Context) {
	var req models.CreateProposalRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "VALIDATION_ERROR", Message: err.Error()},
		})
		return
	}

	userIDStr, _ := c.Get(middleware.ContextKeyUserID)
	userID, err := uuid.Parse(userIDStr.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "INVALID_USER", Message: "Invalid user ID in token"},
		})
		return
	}

	proposal, err := h.svc.CreateProposal(c.Request.Context(), req, userID)
	if err != nil {
		h.logger.Error("Failed to create proposal", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.APIError{
			Error: models.ErrorDetail{Code: "INTERNAL_ERROR", Message: "Failed to create proposal"},
		})
		return
	}

	c.JSON(http.StatusCreated, models.APIResponse{Data: proposal})
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && (s == substr || len(s) > 0 && containsImpl(s, substr))
}

func containsImpl(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
