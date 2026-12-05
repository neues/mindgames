SELECT w.word, array_agg(wd.definition ORDER BY wd.position) AS "definitions!"
FROM words w JOIN word_definitions wd ON wd.word = w.word
WHERE w.word = ANY($1::text[])
GROUP BY w.word