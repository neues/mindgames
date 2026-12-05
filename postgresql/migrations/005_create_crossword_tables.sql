CREATE TABLE mini_crossword_puzzles (
    id SERIAL PRIMARY KEY,
    date DATE UNIQUE NOT NULL,
    day_number INTEGER UNIQUE NOT NULL
);

CREATE TABLE mini_crossword_words (
    id SERIAL PRIMARY KEY,
    puzzle_id INTEGER NOT NULL REFERENCES mini_crossword_puzzles(id) ON DELETE CASCADE,
    word VARCHAR(255) NOT NULL,
    definition TEXT NOT NULL,
    hint TEXT,
    start_row INTEGER NOT NULL,
    start_col INTEGER NOT NULL,
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('across', 'down')),
    length INTEGER GENERATED ALWAYS AS (LENGTH(word)) STORED
);

CREATE INDEX idx_mini_crossword_words_puzzle_id ON mini_crossword_words(puzzle_id);

CREATE TABLE mini_crossword_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    puzzle_id INTEGER NOT NULL REFERENCES mini_crossword_puzzles(id) ON DELETE CASCADE,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    time_taken_seconds INTEGER,
    current_grid JSONB,
    UNIQUE(user_id, puzzle_id)
);

CREATE INDEX idx_mini_crossword_sessions_user_puzzle ON mini_crossword_sessions(user_id, puzzle_id);