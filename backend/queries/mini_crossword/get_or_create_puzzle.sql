INSERT INTO mini_crossword_puzzles (date, day_number)
VALUES (
  $1,
  (SELECT COALESCE(MAX(day_number), 0) + 1 FROM mini_crossword_puzzles)
)
ON CONFLICT (date) DO UPDATE SET date = EXCLUDED.date
RETURNING id, date, day_number