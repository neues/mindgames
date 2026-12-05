SELECT COUNT(*) > 0
FROM gmlw_sessions gs
JOIN gmlw_daily_words dw ON gs.daily_word_id = dw.id
WHERE gs.user_id = $1
AND dw.date = $2
AND gs.game_status IN ('won', 'lost')