SELECT COUNT(*) FROM unnest($1::text[]) AS t(word)
WHERE NOT EXISTS (SELECT 1 FROM word_definitions wd WHERE wd.word = t.word)