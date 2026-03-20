.PHONY: help infra infra-down migrate seed dev dev-auth dev-wallet dev-market dev-trading dev-web test clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# Infrastructure
infra: ## Start local infrastructure (Postgres, Redis, Kafka, Elasticsearch)
	docker compose up -d

infra-down: ## Stop local infrastructure
	docker compose down

infra-reset: ## Reset all infrastructure data
	docker compose down -v
	docker compose up -d

# Database
migrate: ## Run database migrations
	psql "postgresql://gecko:gecko_dev@localhost:5432/gecko_rummy" -f scripts/init-db.sql

seed: ## Seed development data
	psql "postgresql://gecko:gecko_dev@localhost:5432/gecko_rummy" -f scripts/seed.sql

# Services
dev-auth: ## Start auth service in dev mode
	cd services/auth-service && npm run dev

dev-wallet: ## Start scales wallet service in dev mode
	cd services/scales-wallet-service && go run cmd/server/main.go

dev-market: ## Start market service in dev mode
	cd services/market-service && go run cmd/server/main.go

dev-trading: ## Start trading engine in dev mode
	cd services/trading-engine && cargo run

dev-web: ## Start web frontend in dev mode
	cd clients/web && npm run dev

dev: ## Start all services (requires tmux)
	@echo "Starting all services..."
	@echo "Run each service in separate terminals:"
	@echo "  make dev-auth"
	@echo "  make dev-wallet"
	@echo "  make dev-market"
	@echo "  make dev-trading"
	@echo "  make dev-web"

# Testing
test-auth: ## Run auth service tests
	cd services/auth-service && npm test

test-wallet: ## Run wallet service tests
	cd services/scales-wallet-service && go test ./...

test-market: ## Run market service tests
	cd services/market-service && go test ./...

test-trading: ## Run trading engine tests
	cd services/trading-engine && cargo test

test-web: ## Run web frontend tests
	cd clients/web && npm test

test: test-auth test-wallet test-market test-trading ## Run all tests

# Build
build-auth: ## Build auth service
	cd services/auth-service && npm run build

build-wallet: ## Build wallet service
	cd services/scales-wallet-service && go build -o bin/server cmd/server/main.go

build-market: ## Build market service
	cd services/market-service && go build -o bin/server cmd/server/main.go

build-trading: ## Build trading engine
	cd services/trading-engine && cargo build --release

build: build-auth build-wallet build-market build-trading ## Build all services

# Cleanup
clean: ## Clean build artifacts
	rm -rf services/auth-service/dist
	rm -rf services/scales-wallet-service/bin
	rm -rf services/market-service/bin
	rm -rf services/trading-engine/target
	rm -rf clients/web/dist
