CREATE TABLE IF NOT EXISTS words (
    word TEXT PRIMARY KEY,
    is_proper_noun BOOLEAN NOT NULL DEFAULT FALSE,
    popularity INTEGER NOT NULL DEFAULT 0,
    word_length INTEGER GENERATED ALWAYS AS (LENGTH(word)) STORED,
    last_used_date DATE
);

CREATE INDEX IF NOT EXISTS idx_words_length ON words (word_length);
CREATE INDEX IF NOT EXISTS idx_words_length_proper ON words (word_length, is_proper_noun);
CREATE INDEX IF NOT EXISTS idx_words_last_used ON words (last_used_date);

CREATE TABLE IF NOT EXISTS word_definitions (
    word TEXT NOT NULL REFERENCES words(word) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    definition TEXT NOT NULL,
    pos TEXT,
    sense_key TEXT,
    synonyms TEXT[],
    PRIMARY KEY (word, position)
);