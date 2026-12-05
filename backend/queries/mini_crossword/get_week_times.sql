SELECT
    u.id AS user_id,
    u.display_name,
    mcp.date,
    COALESCE(mcs.time_taken_seconds, 0) AS time
FROM mini_crossword_sessions mcs
JOIN users u ON mcs.user_id = u.id
JOIN mini_crossword_puzzles mcp ON mcs.puzzle_id = mcp.id
WHERE mcp.date >= $1
  AND mcp.date <= $2
  AND mcs.completed_at IS NOT NULL
ORDER BY u.display_name, mcp.date ASC