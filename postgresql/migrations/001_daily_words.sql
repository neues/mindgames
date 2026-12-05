-- Create gmlw_daily_words table
CREATE TABLE IF NOT EXISTS gmlw_daily_words (
    id SERIAL PRIMARY KEY,
    day_number INTEGER NOT NULL UNIQUE,
    word VARCHAR(5) NOT NULL,
    date DATE NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create an index on date for faster lookups
CREATE INDEX idx_daily_words_date ON gmlw_daily_words(date);

-- Create an index on day_number for faster lookups
CREATE INDEX idx_daily_words_day_number ON gmlw_daily_words(day_number);