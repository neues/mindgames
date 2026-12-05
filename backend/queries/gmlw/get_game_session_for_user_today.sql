SELECT gs.id, gs.user_id, gs.daily_word_id, gs.game_status,
    (SELECT COUNT(*)::int FROM gmlw_guesses g WHERE g.game_session_id = gs.id) AS "attempts_used!"
FROM gmlw_sessions gs
WHERE gs.user_id = $1 AND gs.daily_word_id = $2