UPDATE gmlw_sessions
SET game_status = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2