SELECT 
    s.user_id,
    p.date,
    u.display_name
FROM mini_crossword_sessions s
JOIN mini_crossword_puzzles p ON s.puzzle_id = p.id
LEFT JOIN users u ON s.user_id = u.id
WHERE p.date BETWEEN $1 AND $2
  AND s.completed_at IS NULL