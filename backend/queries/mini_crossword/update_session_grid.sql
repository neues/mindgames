UPDATE mini_crossword_sessions
SET current_grid = $1, time_taken_seconds = COALESCE($3, time_taken_seconds)
WHERE id = $2
RETURNING id, user_id, puzzle_id, started_at, completed_at, time_taken_seconds, current_grid