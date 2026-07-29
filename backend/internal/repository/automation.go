package repository

import (
	"one-stop-solution/backend/models"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// AutomateInsert batch-upserts boundaries: rows whose boundary_id already
// exists are updated with the latest API data, new ones are inserted.
func AutomateInsert(db *gorm.DB, data []models.Boundary) error {
	if len(data) == 0 {
		return nil
	}

	return db.Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "boundary_id"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"name", "iso", "type", "canonical", "year_represented",
			"continent", "region", "subregion", "income_group",
			"adm_unit_count", "mean_area_sq_km", "image_preview_url",
			"geo_json_url", "simplified_geo_json_url",
		}),
	}).CreateInBatches(data, 100).Error
}
