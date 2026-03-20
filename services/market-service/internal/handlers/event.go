package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"

	"github.com/gecko-rummy/market-service/internal/models"
	"github.com/gecko-rummy/market-service/internal/service"
)

type EventHandler struct {
	svc    *service.MarketService
	logger *zap.Logger
}

func NewEventHandler(svc *service.MarketService, logger *zap.Logger) *EventHandler {
	return &EventHandler{svc: svc, logger: logger}
}

func (h *EventHandler) ListEvents(c *gin.Context) {
	events, err := h.svc.ListEvents(c.Request.Context())
	if err != nil {
		h.logger.Error("Failed to list events", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.APIError{
			Error: models.ErrorDetail{Code: "INTERNAL_ERROR", Message: "Failed to list events"},
		})
		return
	}

	if events == nil {
		events = []models.Event{}
	}

	c.JSON(http.StatusOK, models.APIResponse{Data: events})
}

func (h *EventHandler) GetEvent(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, models.APIError{
			Error: models.ErrorDetail{Code: "INVALID_ID", Message: "Invalid event ID format"},
		})
		return
	}

	event, err := h.svc.GetEvent(c.Request.Context(), id)
	if err != nil {
		h.logger.Error("Failed to get event", zap.Error(err))
		c.JSON(http.StatusInternalServerError, models.APIError{
			Error: models.ErrorDetail{Code: "INTERNAL_ERROR", Message: "Failed to get event"},
		})
		return
	}

	if event == nil {
		c.JSON(http.StatusNotFound, models.APIError{
			Error: models.ErrorDetail{Code: "NOT_FOUND", Message: "Event not found"},
		})
		return
	}

	c.JSON(http.StatusOK, models.APIResponse{Data: event})
}
