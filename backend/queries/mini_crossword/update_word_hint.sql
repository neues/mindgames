UPDATE mini_crossword_words
SET hint = $3
WHERE puzzle_id = $1 AND word = $2