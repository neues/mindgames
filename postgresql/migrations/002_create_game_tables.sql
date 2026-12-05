-- Create gmlw_sessions table
CREATE TABLE IF NOT EXISTS gmlw_sessions (
    id SERIAL PRIMARY KEY,
    session_id UUID NOT NULL UNIQUE,
    daily_word_id INTEGER NOT NULL REFERENCES gmlw_daily_words(id),
    game_status VARCHAR(20) NOT NULL DEFAULT 'in_progress',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create gmlw_guesses table
CREATE TABLE IF NOT EXISTS gmlw_guesses (
    id SERIAL PRIMARY KEY,
    game_session_id INTEGER NOT NULL REFERENCES gmlw_sessions(id) ON DELETE CASCADE,
    guess_number INTEGER NOT NULL,
    word_guessed VARCHAR(5) NOT NULL,
    evaluation_result JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(game_session_id, guess_number)
);

-- Create indexes
CREATE INDEX idx_game_sessions_session_id ON gmlw_sessions(session_id);
CREATE INDEX idx_game_sessions_status ON gmlw_sessions(game_status);
CREATE INDEX idx_guesses_game_session_id ON gmlw_guesses(game_session_id);