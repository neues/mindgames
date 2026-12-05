INSERT INTO gmlw_daily_words (day_number, word, date)
VALUES ($1, $2, $3)
RETURNING id, day_number, word, date