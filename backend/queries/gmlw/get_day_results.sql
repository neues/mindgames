SELECT u.id AS user_id, COALESCE(u.display_name, 'Unknown') AS display_name, gs.game_status,
    (SELECT COUNT(*)::int FROM gmlw_guesses g WHERE g.game_session_id = gs.id) AS "attempts_used!",
    json_agg(
        (SELECT json_agg(elem->>'result') FROM jsonb_array_elements(g.evaluation_result) AS elem)
        ORDER BY g.guess_number
    ) AS evaluations
FROM gmlw_sessions gs
JOIN users u ON gs.user_id = u.id
JOIN gmlw_daily_words dw ON gs.daily_word_id = dw.id
JOIN gmlw_guesses g ON g.game_session_id = gs.id
WHERE dw.date = $2 AND gs.game_status IN ('won', 'lost')
GROUP BY u.id, u.display_name, gs.game_status, gs.id, gs.user_id
ORDER BY (gs.user_id = $1) DESC,
    (SELECT COUNT(*) FROM gmlw_guesses g WHERE g.game_session_id = gs.id) ASC
LIMIT $3