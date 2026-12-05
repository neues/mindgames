SELECT
    COALESCE(u.display_name, 'Unknown') AS display_name,
    COALESCE(mcs.time_taken_seconds, 0) AS time_taken_seconds
FROM mini_crossword_sessions mcs
JOIN users u ON mcs.user_id = u.id
JOIN mini_crossword_puzzles mcp ON mcs.puzzle_id = mcp.id
WHERE mcp.date = $1
AND mcs.completed_at IS NOT NULL
ORDER BY
    (u.id = $2) DESC,
    mcs.time_taken_seconds ASC