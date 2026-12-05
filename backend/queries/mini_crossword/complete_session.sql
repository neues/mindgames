UPDATE mini_crossword_sessions
SET completed_at = NOW()
WHERE id = $1