INSERT INTO users (authentik_sub, display_name, email)
VALUES ($1, $2, $3)
ON CONFLICT (authentik_sub) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        email = EXCLUDED.email,
        updated_at = CURRENT_TIMESTAMP
RETURNING id