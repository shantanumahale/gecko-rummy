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

	"github.com/gecko-rummy/scales-wallet-service/internal/database"
	"github.com/gecko-rummy/scales-wallet-service/internal/handlers"
	"github.com/gecko-rummy/scales-wallet-service/internal/middleware"
	"github.com/gecko-rummy/scales-wallet-service/internal/service"
)

func main() {
	logger, _ := zap.NewProduction()
	defer logger.Sync()

	port := os.Getenv("PORT")
	if port == "" {
		port = "3002"
	}

	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		dsn = "postgresql://gecko:gecko_dev@localhost:5432/gecko_rummy"
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := database.NewPool(ctx, dsn, logger)
	if err != nil {
		logger.Fatal("failed to connect to database", zap.Error(err))
	}
	defer pool.Close()

	walletService := service.NewWalletService(pool, logger)
	walletHandler := handlers.NewWalletHandler(walletService, logger)

	router := gin.Default()

	// Health check
	router.GET("/health", func(c *gin.Context) {
		if err := pool.Ping(c.Request.Context()); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{
				"status":   "unhealthy",
				"database": "disconnected",
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"status":  "healthy",
			"service": "scales-wallet-service",
			"version": "1.0.0",
		})
	})

	// Authenticated user endpoints
	auth := router.Group("/wallet")
	auth.Use(middleware.AuthRequired())
	{
		auth.GET("", walletHandler.GetBalance)
		auth.POST("/daily-bonus", walletHandler.ClaimDailyBonus)
		auth.GET("/transactions", walletHandler.GetTransactions)
		auth.POST("/check-trade-limit", walletHandler.CheckTradeLimit)
	}

	// Internal service endpoints (no auth - called by other services)
	internal := router.Group("/wallet")
	{
		internal.POST("/reserve", walletHandler.Reserve)
		internal.POST("/release", walletHandler.Release)
		internal.POST("/settle-trade", walletHandler.SettleTrade)
	}

	srv := &http.Server{
		Addr:         fmt.Sprintf(":%s", port),
		Handler:      router,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		logger.Info("starting scales-wallet-service", zap.String("port", port))
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("server failed", zap.Error(err))
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("shutting down server...")
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Fatal("server forced to shutdown", zap.Error(err))
	}

	logger.Info("server stopped")
}
