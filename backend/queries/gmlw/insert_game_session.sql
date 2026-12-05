INSERT INTO gmlw_sessions (user_id, daily_word_id, game_status)
VALUES ($1, $2, 'in_progress')
RETURNING id, user_id, game_status, 0 AS "attempts_used!"