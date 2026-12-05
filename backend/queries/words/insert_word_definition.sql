INSERT INTO word_definitions (word, position, definition, pos, sense_key, synonyms)
VALUES ($1, $2, $3, $4, $5, $6)
ON CONFLICT (word, position) DO NOTHING;