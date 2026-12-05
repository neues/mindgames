SELECT id, user_id, puzzle_id, started_at, completed_at, time_taken_seconds, current_grid
FROM mini_crossword_sessions
WHERE user_id = $1 AND puzzle_id = $2