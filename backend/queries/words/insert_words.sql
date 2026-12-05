INSERT INTO words (word, is_proper_noun, popularity)
VALUES ($1, $2, $3)
ON CONFLICT (word) DO NOTHING;