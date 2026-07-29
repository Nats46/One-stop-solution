package models

type Country struct {
	ID         int     `json:"id"`
	Name       string  `json:"name"`
	Code       string  `json:"code"`
	Capital    string  `json:"capital"`
	Population int64   `json:"population"`
	Area       float64 `json:"area"`
	Currency   string  `json:"currency"`
	Region     string  `json:"region"`
	Level      string  `json:"level"`
}
