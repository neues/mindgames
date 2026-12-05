SELECT dw.date, gs.game_status,
    (SELECT COUNT(*)::int FROM gmlw_guesses g WHERE g.game_session_id = gs.id) AS "attempts_used!"
FROM gmlw_sessions gs
JOIN gmlw_daily_words dw ON dw.id = gs.daily_word_id
WHERE gs.user_id = $1
ORDER BY dw.date DESC