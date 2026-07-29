package responses

// GeoBoundary is a single record from the geoBoundaries API.
// The API sends numeric values as strings, hence AdmUnitCount/MeanAreaSqKM.
type GeoBoundary struct {
	BoundaryID           string `json:"boundaryID"`
	BoundaryName         string `json:"boundaryName"`
	BoundaryISO          string `json:"boundaryISO"`
	BoundaryType         string `json:"boundaryType"`
	Canonical            string `json:"boundaryCanonical"`
	YearRepresented      string `json:"boundaryYearRepresented"`
	Continent            string `json:"Continent"`
	Region               string `json:"UNSDG-region"`
	Subregion            string `json:"UNSDG-subregion"`
	IncomeGroup          string `json:"worldBankIncomeGroup"`
	AdmUnitCount         string `json:"admUnitCount"`
	MeanAreaSqKM         string `json:"meanAreaSqKM"`
	ImagePreviewURL      string `json:"imagePreview"`
	GeoJSONURL           string `json:"gjDownloadURL"`
	SimplifiedGeoJSONURL string `json:"simplifiedGeometryGeoJSON"`
}
