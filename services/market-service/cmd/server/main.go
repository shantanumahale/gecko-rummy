package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"go.uber.org/zap"

	"github.com/gecko-rummy/market-service/internal/database"
	"github.com/gecko-rummy/market-service/internal/handlers"
	"github.com/gecko-rummy/market-service/internal/middleware"
	"github.com/gecko-rummy/market-service/internal/service"
)

func main() {
	logger, _ := zap.NewProduction()
	defer logger.Sync()

	// Configuration
	port := getEnv("PORT", "3003")
	dbURL := getEnv("DATABASE_URL", "postgresql://gecko:gecko_dev@localhost:5432/gecko_rummy")
	jwtSecret := getEnv("JWT_SECRET", "dev-secret-change-in-production")

	// Database
	db, err := database.New(dbURL, logger)
	if err != nil {
		logger.Fatal("Failed to connect to database", zap.Error(err))
	}
	defer db.Close()

	// Service layer
	marketSvc := service.NewMarketService(db, logger)

	// Handlers
	marketHandler := handlers.NewMarketHandler(marketSvc, logger)
	eventHandler := handlers.NewEventHandler(marketSvc, logger)

	// Router
	router := gin.Default()

	// Health check
	router.GET("/health", func(c *gin.Context) {
		if err := db.Health(c.Request.Context()); err != nil {
			c.JSON(http.StatusServiceUnavailable, models_apiError("UNHEALTHY", "Database connection failed"))
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"status":  "ok",
			"service": "market-service",
			"time":    time.Now().UTC(),
		})
	})

	// Public routes
	router.GET("/markets", marketHandler.ListMarkets)
	router.GET("/markets/:id", marketHandler.GetMarket)
	router.GET("/markets/:id/history", marketHandler.GetPriceHistory)
	router.GET("/events", eventHandler.ListEvents)
	router.GET("/events/:id", eventHandler.GetEvent)

	// Auth-required routes
	auth := router.Group("")
	auth.Use(middleware.AuthRequired(jwtSecret))
	{
		// Admin-only market management
		admin := auth.Group("")
		admin.Use(middleware.AdminOnly())
		{
			admin.POST("/markets", marketHandler.CreateMarket)
			admin.PATCH("/markets/:id", marketHandler.UpdateMarket)
		}

		// Community proposals (Komodo+ tier)
		proposals := auth.Group("")
		proposals.Use(middleware.KomodoTierRequired())
		{
			proposals.POST("/markets/proposals", marketHandler.CreateProposal)
		}
	}

	// Server
	srv := &http.Server{
		Addr:         fmt.Sprintf(":%s", port),
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	go func() {
		logger.Info("Market service starting", zap.String("port", port))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("Server failed", zap.Error(err))
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("Shutting down market service...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logger.Fatal("Server forced shutdown", zap.Error(err))
	}

	logger.Info("Market service stopped")
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func models_apiError(code, message string) gin.H {
	return gin.H{
		"error": gin.H{
			"code":    code,
			"message": message,
		},
	}
}
