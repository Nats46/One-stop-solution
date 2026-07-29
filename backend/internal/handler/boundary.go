package handler

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"one-stop-solution/backend/internal/repository"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

var (
	isoPattern   = regexp.MustCompile(`^[A-Za-z]{3}$`)
	levelPattern = regexp.MustCompile(`^ADM[0-9]$`)
)

// BoundaryHandler serves stored boundary data.
type BoundaryHandler struct {
	db *gorm.DB

	// geoCache caches proxied GeoJSON payloads keyed by "ISO:LEVEL" so
	// repeated map drill-downs don't re-download from geoBoundaries.
	geoCache   map[string][]byte
	geoCacheMu sync.RWMutex
}

// NewBoundaryHandler creates a BoundaryHandler with the given database.
func NewBoundaryHandler(db *gorm.DB) *BoundaryHandler {
	return &BoundaryHandler{db: db, geoCache: make(map[string][]byte)}
}

// GetByISO returns all boundary levels for an ISO alpha-3 country code.
func (h *BoundaryHandler) GetByISO(c *gin.Context) {
	iso := strings.ToUpper(c.Param("iso"))
	if !isoPattern.MatchString(iso) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "iso must be a 3-letter code, e.g. USA"})
		return
	}

	boundaries, err := repository.FindBoundariesByISO(h.db, iso)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if len(boundaries) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "no boundaries found for " + iso})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"iso":   iso,
		"count": len(boundaries),
		"data":  boundaries,
	})
}

// GetByISOAndLevel returns a single boundary level for an ISO alpha-3 code,
// e.g. GET /api/boundaries/JPN/ADM1.
func (h *BoundaryHandler) GetByISOAndLevel(c *gin.Context) {
	iso, level, ok := parseISOAndLevel(c)
	if !ok {
		return
	}

	boundary, err := repository.FindBoundaryByISOAndLevel(h.db, iso, level)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "no boundary found for " + iso + " " + level})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"iso":   iso,
		"level": level,
		"data":  boundary,
	})
}

// GetGeoJSON proxies the boundary's GeoJSON from geoBoundaries. The files
// live in Git LFS behind a redirect chain whose first hop sends no usable
// CORS header, so browsers cannot fetch them directly — the server fetches
// them instead. Responses are cached in memory.
func (h *BoundaryHandler) GetGeoJSON(c *gin.Context) {
	iso, level, ok := parseISOAndLevel(c)
	if !ok {
		return
	}

	cacheKey := iso + ":" + level
	h.geoCacheMu.RLock()
	if payload, hit := h.geoCache[cacheKey]; hit {
		h.geoCacheMu.RUnlock()
		c.Data(http.StatusOK, "application/geo+json", payload)
		return
	}
	h.geoCacheMu.RUnlock()

	boundary, err := repository.FindBoundaryByISOAndLevel(h.db, iso, level)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "no boundary found for " + iso + " " + level})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Prefer the simplified geometry for fast rendering; fall back to full.
	url := boundary.SimplifiedGeoJSONURL
	if url == "" {
		url = boundary.GeoJSONURL
	}
	if url == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "no GeoJSON available for " + iso + " " + level})
		return
	}

	client := &http.Client{Timeout: 120 * time.Second}
	resp, err := client.Get(url)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": fmt.Sprintf("fetching geojson: %v", err)})
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		c.JSON(http.StatusBadGateway, gin.H{"error": fmt.Sprintf("geoBoundaries returned status %d", resp.StatusCode)})
		return
	}

	payload, err := io.ReadAll(resp.Body)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": fmt.Sprintf("reading geojson: %v", err)})
		return
	}

	h.geoCacheMu.Lock()
	h.geoCache[cacheKey] = payload
	h.geoCacheMu.Unlock()

	c.Data(http.StatusOK, "application/geo+json", payload)
}

// parseISOAndLevel extracts and validates the :iso and :level path params,
// writing the error response and returning false when invalid.
func parseISOAndLevel(c *gin.Context) (iso, level string, ok bool) {
	iso = strings.ToUpper(c.Param("iso"))
	if !isoPattern.MatchString(iso) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "iso must be a 3-letter code, e.g. USA"})
		return "", "", false
	}

	level = strings.ToUpper(c.Param("level"))
	if !levelPattern.MatchString(level) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "level must look like ADM0, ADM1, ... ADM9"})
		return "", "", false
	}

	return iso, level, true
}
