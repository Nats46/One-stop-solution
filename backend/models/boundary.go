package models

// Boundary represents a geoBoundaries administrative boundary record.
// BoundaryID is the natural unique key, making imports idempotent.
type Boundary struct {
	ID                   uint    `gorm:"primaryKey" json:"id"`
	BoundaryID           string  `gorm:"uniqueIndex;size:64" json:"boundaryId"`
	Name                 string  `gorm:"size:255" json:"boundaryName"`
	ISO                  string  `gorm:"size:8;index" json:"boundaryIso"`
	Type                 string  `gorm:"size:8" json:"boundaryType"`
	Canonical            string  `gorm:"size:128" json:"boundaryCanonical"`
	YearRepresented      string  `gorm:"size:32" json:"boundaryYearRepresented"`
	Continent            string  `gorm:"size:64" json:"continent"`
	Region               string  `gorm:"size:128" json:"region"`
	Subregion            string  `gorm:"size:128" json:"subregion"`
	IncomeGroup          string  `gorm:"size:64" json:"incomeGroup"`
	AdmUnitCount         int     `json:"admUnitCount"`
	MeanAreaSqKM         float64 `json:"meanAreaSqKm"`
	ImagePreviewURL      string  `gorm:"size:512" json:"imagePreviewUrl"`
	GeoJSONURL           string  `gorm:"size:512" json:"geoJsonUrl"`
	SimplifiedGeoJSONURL string  `gorm:"size:512" json:"simplifiedGeoJsonUrl"`
}
