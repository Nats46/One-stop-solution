package handler

import (
	"net/http"

	"one-stop-solution/backend/internal/service"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// AutomationHandler handles boundary-import requests.
type AutomationHandler struct {
	db *gorm.DB
}

// NewAutomationHandler creates an AutomationHandler with the given database.
func NewAutomationHandler(db *gorm.DB) *AutomationHandler {
	return &AutomationHandler{db: db}
}

// Automation imports all geoBoundaries records into the database.
func (h *AutomationHandler) Automation(c *gin.Context) {
	count, err := service.Automation(h.db)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Successfully automated",
		"records": count,
	})
}
