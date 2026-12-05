INSERT INTO word_definitions (word, position, definition)
VALUES ($1, $2, $3)
ON CONFLICT (word, position) DO NOTHING