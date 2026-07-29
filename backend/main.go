package main

import (
	"log"
	"net/http"
	"time"

	"one-stop-solution/backend/config"
	"one-stop-solution/backend/database"
	"one-stop-solution/backend/internal/handler"
	"one-stop-solution/backend/models"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()

	db, err := database.ConnectDB(cfg)
	if err != nil {
		log.Fatalf("connecting to database: %v", err)
	}

	if err := db.AutoMigrate(&models.Boundary{}); err != nil {
		log.Fatalf("migrating database: %v", err)
	}

	automationHandler := handler.NewAutomationHandler(db)
	boundaryHandler := handler.NewBoundaryHandler(db)

	router := gin.Default()

	// Permissive CORS for local development: the frontend is served from a
	// different origin (file:// or another port). Restrict in production.
	router.Use(cors.New(cors.Config{
		AllowAllOrigins: true,
		AllowMethods:    []string{"GET", "POST", "OPTIONS"},
		AllowHeaders:    []string{"Origin", "Content-Type"},
		MaxAge:          12 * time.Hour,
	}))

	router.GET("/", func(c *gin.Context) {
		c.String(http.StatusOK, "hello world")
	})
	router.POST("/automation", automationHandler.Automation)
	router.GET("/api/boundaries/:iso", boundaryHandler.GetByISO)
	router.GET("/api/boundaries/:iso/:level", boundaryHandler.GetByISOAndLevel)
	router.GET("/api/boundaries/:iso/:level/geojson", boundaryHandler.GetGeoJSON)

	log.Printf("Server starting on :%s", cfg.ServerPort)
	if err := router.Run(":" + cfg.ServerPort); err != nil {
		log.Fatalf("starting server: %v", err)
	}
}
