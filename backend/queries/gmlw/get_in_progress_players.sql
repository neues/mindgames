SELECT COALESCE(u.display_name, 'Unknown')
FROM gmlw_sessions gs
JOIN users u ON gs.user_id = u.id
JOIN gmlw_daily_words dw ON gs.daily_word_id = dw.id
WHERE dw.date = $1
AND gs.game_status = 'in_progress'