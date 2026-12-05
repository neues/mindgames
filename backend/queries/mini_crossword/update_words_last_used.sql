UPDATE words
SET last_used_date = CURRENT_DATE
WHERE word = ANY($1)