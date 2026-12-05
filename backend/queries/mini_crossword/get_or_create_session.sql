INSERT INTO mini_crossword_sessions (user_id, puzzle_id)
VALUES ($1, $2)
ON CONFLICT (user_id, puzzle_id) 
DO UPDATE SET started_at = mini_crossword_sessions.started_at
RETURNING id, user_id, puzzle_id, started_at, completed_at, time_taken_seconds, current_grid