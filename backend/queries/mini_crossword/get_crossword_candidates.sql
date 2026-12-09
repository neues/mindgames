SELECT w.word, array_agg(wd.definition ORDER BY wd.position) AS "definitions!"
FROM words w
JOIN word_definitions wd ON wd.word = w.word
WHERE w.word_length = ANY($1::int[])
  AND w.is_proper_noun = false
  AND w.popularity >= CASE WHEN w.word_length >= 6 THEN $3::int ELSE $2::int END
  AND (w.last_used_date IS NULL OR w.last_used_date < CURRENT_DATE - INTERVAL '60 days')
  AND NOT EXISTS (
    SELECT 1 FROM word_definitions wd2
    WHERE wd2.word = w.word AND wd2.definition ~* '\m(slur|derogatory|offensive)\M'
  )
GROUP BY w.word
ORDER BY RANDOM()