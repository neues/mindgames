SELECT word, definition
FROM mini_crossword_words
WHERE puzzle_id = $1 AND (hint IS NULL OR TRIM(hint) = '')