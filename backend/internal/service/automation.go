package service

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"one-stop-solution/backend/internal/repository"
	"one-stop-solution/backend/models"
	"one-stop-solution/backend/responses"

	"gorm.io/gorm"
)

const geoBoundariesURL = "https://www.geoboundaries.org/api/current/gbOpen/ALL/ALL/"

var httpClient = &http.Client{Timeout: 60 * time.Second}

// Automation fetches all boundaries from the geoBoundaries API and stores
// them in the database. It returns the number of records processed.
func Automation(db *gorm.DB) (int, error) {
	resp, err := httpClient.Get(geoBoundariesURL)
	if err != nil {
		return 0, fmt.Errorf("fetching boundaries: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return 0, fmt.Errorf("geoboundaries API returned status %d", resp.StatusCode)
	}

	var res []responses.GeoBoundary
	if err := json.NewDecoder(resp.Body).Decode(&res); err != nil {
		return 0, fmt.Errorf("decoding boundaries: %w", err)
	}

	boundaries := make([]models.Boundary, 0, len(res))
	for _, r := range res {
		boundaries = append(boundaries, models.Boundary{
			BoundaryID:           r.BoundaryID,
			Name:                 r.BoundaryName,
			ISO:                  r.BoundaryISO,
			Type:                 r.BoundaryType,
			Canonical:            r.Canonical,
			YearRepresented:      r.YearRepresented,
			Continent:            r.Continent,
			Region:               r.Region,
			Subregion:            r.Subregion,
			IncomeGroup:          r.IncomeGroup,
			AdmUnitCount:         parseInt(r.AdmUnitCount),
			MeanAreaSqKM:         parseFloat(r.MeanAreaSqKM),
			ImagePreviewURL:      r.ImagePreviewURL,
			GeoJSONURL:           r.GeoJSONURL,
			SimplifiedGeoJSONURL: r.SimplifiedGeoJSONURL,
		})
	}

	if err := repository.AutomateInsert(db, boundaries); err != nil {
		return 0, fmt.Errorf("inserting boundaries: %w", err)
	}

	return len(boundaries), nil
}

// parseInt converts a numeric API string ("56") to int, returning 0 on
// empty or non-numeric values such as "nan".
func parseInt(s string) int {
	n, _ := strconv.Atoi(strings.TrimSpace(s))
	return n
}

// parseFloat converts a numeric API string ("167051.82") to float64,
// returning 0 on empty or non-numeric values.
func parseFloat(s string) float64 {
	f, _ := strconv.ParseFloat(strings.TrimSpace(s), 64)
	return f
}
