package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"github.com/gecko-rummy/market-service/internal/models"
)

const (
	ContextKeyUserID = "userId"
	ContextKeyRole   = "role"
	ContextKeyTier   = "tier"
)

func AuthRequired(jwtSecret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, models.APIError{
				Error: models.ErrorDetail{
					Code:    "UNAUTHORIZED",
					Message: "Missing Authorization header",
				},
			})
			c.Abort()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			c.JSON(http.StatusUnauthorized, models.APIError{
				Error: models.ErrorDetail{
					Code:    "UNAUTHORIZED",
					Message: "Invalid Authorization header format",
				},
			})
			c.Abort()
			return
		}

		tokenString := parts[1]

		token, err := jwt.Parse(tokenString, func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return []byte(jwtSecret), nil
		})

		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, models.APIError{
				Error: models.ErrorDetail{
					Code:    "UNAUTHORIZED",
					Message: "Invalid or expired token",
				},
			})
			c.Abort()
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.JSON(http.StatusUnauthorized, models.APIError{
				Error: models.ErrorDetail{
					Code:    "UNAUTHORIZED",
					Message: "Invalid token claims",
				},
			})
			c.Abort()
			return
		}

		userID, _ := claims["userId"].(string)
		role, _ := claims["role"].(string)
		tier, _ := claims["tier"].(string)

		if userID == "" {
			c.JSON(http.StatusUnauthorized, models.APIError{
				Error: models.ErrorDetail{
					Code:    "UNAUTHORIZED",
					Message: "Token missing userId",
				},
			})
			c.Abort()
			return
		}

		c.Set(ContextKeyUserID, userID)
		c.Set(ContextKeyRole, role)
		c.Set(ContextKeyTier, tier)

		c.Next()
	}
}

func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get(ContextKeyRole)
		if !exists {
			c.JSON(http.StatusForbidden, models.APIError{
				Error: models.ErrorDetail{
					Code:    "FORBIDDEN",
					Message: "Admin access required",
				},
			})
			c.Abort()
			return
		}

		roleStr, _ := role.(string)
		if roleStr != "admin" && roleStr != "market_creator" {
			c.JSON(http.StatusForbidden, models.APIError{
				Error: models.ErrorDetail{
					Code:    "FORBIDDEN",
					Message: "Admin access required",
				},
			})
			c.Abort()
			return
		}

		c.Next()
	}
}

func KomodoTierRequired() gin.HandlerFunc {
	return func(c *gin.Context) {
		tier, exists := c.Get(ContextKeyTier)
		if !exists {
			c.JSON(http.StatusForbidden, models.APIError{
				Error: models.ErrorDetail{
					Code:    "FORBIDDEN",
					Message: "Komodo+ tier required to submit proposals",
				},
			})
			c.Abort()
			return
		}

		tierStr, _ := tier.(string)
		allowed := map[string]bool{
			"komodo": true,
			"dragon": true,
		}
		if !allowed[tierStr] {
			c.JSON(http.StatusForbidden, models.APIError{
				Error: models.ErrorDetail{
					Code:    "FORBIDDEN",
					Message: "Komodo+ tier required to submit proposals",
				},
			})
			c.Abort()
			return
		}

		c.Next()
	}
}
