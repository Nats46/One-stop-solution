package repository

import (
	"one-stop-solution/backend/models"

	"gorm.io/gorm"
)

// FindBoundariesByISO returns all boundary levels for the given ISO alpha-3
// code, ordered by administrative level (ADM0, ADM1, ...).
func FindBoundariesByISO(db *gorm.DB, iso string) ([]models.Boundary, error) {
	var boundaries []models.Boundary
	err := db.Where("iso = ?", iso).Order("type ASC").Find(&boundaries).Error
	return boundaries, err
}

// FindBoundaryByISOAndLevel returns a single boundary level (e.g. ADM1) for
// the given ISO alpha-3 code. Returns gorm.ErrRecordNotFound when absent.
func FindBoundaryByISOAndLevel(db *gorm.DB, iso, level string) (models.Boundary, error) {
	var boundary models.Boundary
	err := db.Where("iso = ? AND type = ?", iso, level).First(&boundary).Error
	return boundary, err
}
