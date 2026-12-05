SELECT 
    id, 
    puzzle_id, 
    word, 
    COALESCE(hint, '') as hint, 
    start_row, 
    start_col, 
    direction, 
    length
FROM mini_crossword_words
WHERE puzzle_id = $1
ORDER BY start_row, start_col, direction