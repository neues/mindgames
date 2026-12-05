CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    authentik_sub VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255),
    email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_authentik_sub ON users(authentik_sub);

ALTER TABLE gmlw_sessions
    DROP COLUMN session_id,
    ADD COLUMN user_id UUID NOT NULL REFERENCES users(id);

CREATE INDEX idx_game_sessions_user_id ON gmlw_sessions(user_id);