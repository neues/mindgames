SELECT w.word, array_agg(wd.definition ORDER BY wd.position) AS "definitions!"
FROM words w JOIN word_definitions wd ON wd.word = w.word
WHERE w.word_length = ANY($1::int[])
  AND w.is_proper_noun = false
  AND w.popularity >= $2
  AND (w.last_used_date IS NULL OR w.last_used_date < CURRENT_DATE - INTERVAL '100 days')
  AND w.word <> ALL($3::text[])
GROUP BY w.word
ORDER BY RANDOM()
LIMIT $4