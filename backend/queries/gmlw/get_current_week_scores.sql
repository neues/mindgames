SELECT u.id AS user_id, u.display_name, dw.date, gs.game_status,
    CASE WHEN gs.game_status = 'won'
        THEN (SELECT COUNT(*)::int FROM gmlw_guesses g WHERE g.game_session_id = gs.id)
        ELSE 7 END AS score
FROM gmlw_sessions gs
JOIN users u ON gs.user_id = u.id
JOIN gmlw_daily_words dw ON gs.daily_word_id = dw.id
WHERE dw.date >= $1 AND dw.date <= $2 AND gs.game_status IN ('won', 'lost')
ORDER BY u.display_name, dw.date ASC