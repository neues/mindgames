SELECT w.word,
       wd.definition,
       wd.pos,
       wd.synonyms
FROM words w
JOIN word_definitions wd ON wd.word = w.word AND wd.position = 1
WHERE w.word = ANY($1::text[])
ORDER BY w.word