set working-directory := '..'
set dotenv-load
import 'config.just'

# Apply database migrations
migrate dir=".":
    sqlx migrate run --source {{ dir }}/postgresql/migrations

# Build and run the seed_words binary
seed refresh="0" dir=".":
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "{{ refresh }}" = "1" ]; then
        export WORDNET_REFRESH=1
    fi
    cd {{ dir }}/backend && cargo run --release --bin seed_words

# Insert the dev user if absent
dev-user db=db_name:
    sudo -u postgres psql -d {{ db }} -c "INSERT INTO users (id, authentik_sub, display_name, email) VALUES ('00000000-0000-0000-0000-000000000001', 'dev-user-staging', 'Dev User', 'dev@staging.local') ON CONFLICT (id) DO NOTHING;"

# Create the database role and database if absent
create db=db_name:
    #!/usr/bin/env bash
    set -euo pipefail
    sudo -u postgres createuser --superuser {{ db_user }} || true
    sudo -u postgres createdb -O {{ db_user }} "{{ db }}" || true
    sudo -u postgres psql -c "ALTER USER {{ db_user }} WITH PASSWORD '{{ db_pass }}';"

# Drop the database if present
drop db=db_name:
    sudo -u postgres psql -c "DROP DATABASE IF EXISTS \"{{ db }}\" WITH (FORCE);"

# Drop, recreate, migrate, and seed the database
reset db=db_name:
    #!/usr/bin/env bash
    set -euo pipefail
    just db::drop {{ db }}
    just db::create {{ db }}
    export DATABASE_URL="postgres://{{ db_user }}:{{ db_pass }}@localhost:5432/{{ db }}"
    just db::migrate
    just db::seed

# Dump production data, restore into a target database, anonymize user data
sync-from-prod prod_host db_container target_db:
    #!/usr/bin/env bash
    set -euo pipefail
    umask 077
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    DUMP_FILE="/tmp/prod_dump_${TIMESTAMP}.sql"
    ANON_FILE="/tmp/anonymize_${TIMESTAMP}.sql"
    trap 'rm -f "$DUMP_FILE" "$ANON_FILE"' EXIT

    echo "Extracting database dump from production..."
    ssh {{ prod_host }} bash -c "'
        source /opt/mindgames/.env
        docker exec -e PGPASSWORD=\$POSTGRES_PASSWORD {{ db_container }} pg_dump -U \$POSTGRES_USER --no-owner --no-acl --disable-triggers \$POSTGRES_DB
    '" > "$DUMP_FILE"

    cat > "$ANON_FILE" << 'SQL'
    SET search_path TO public;
    SET LOCAL session_replication_role = replica;

    CREATE TEMP TABLE user_id_map ON COMMIT DROP AS
    SELECT id AS old_id, gen_random_uuid() AS new_id FROM users;

    DO $$
    DECLARE
        fk RECORD;
        u RECORD;
        new_name TEXT;
    BEGIN
        FOR fk IN
            SELECT c.conrelid::regclass AS table_name,
                   a.attname AS column_name,
                   array_length(c.conkey, 1) AS column_count
            FROM pg_constraint c
            JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
            WHERE c.contype = 'f' AND c.confrelid = 'users'::regclass
        LOOP
            IF fk.column_count <> 1 THEN
                RAISE EXCEPTION 'multi-column foreign key on % is not supported', fk.table_name;
            END IF;
            EXECUTE format(
                'UPDATE %s t SET %I = m.new_id FROM user_id_map m WHERE t.%I = m.old_id',
                fk.table_name, fk.column_name, fk.column_name
            );
        END LOOP;

        UPDATE users SET id = m.new_id FROM user_id_map m WHERE users.id = m.old_id;
        UPDATE users SET
            authentik_sub = 'anon_' || id::text,
            email = 'user_' || substr(id::text, 1, 8) || '@staging.local';

        FOR u IN SELECT id FROM users LOOP
            SELECT word INTO new_name
            FROM words
            WHERE is_proper_noun = true
            ORDER BY random()
            LIMIT 1;

            IF new_name IS NOT NULL THEN
                UPDATE users SET display_name = new_name WHERE id = u.id;
            END IF;
        END LOOP;
    END $$;
    SQL

    echo "Restoring to {{ target_db }} and anonymizing..."
    cat "$DUMP_FILE" "$ANON_FILE" | sudo -u postgres psql -d {{ target_db }} --single-transaction -v ON_ERROR_STOP=1 > /dev/null
    just db::dev-user {{ target_db }}

# Sync production database to staging, preserving a backup
sync-db-from-prod prod_host db_container:
    #!/usr/bin/env bash
    set -euo pipefail
    umask 077
    BACKUP_FILE="/tmp/staging_backup_$(date +%Y%m%d_%H%M%S).sql"
    sudo -u postgres pg_dump {{ db_name }} > "$BACKUP_FILE"
    echo "Backup saved to: $BACKUP_FILE"
    just db::sync-from-prod {{ prod_host }} {{ db_container }} {{ db_name }}
    echo "Database sync complete"

# Open an interactive psql shell on a database
psql db=db_name:
    sudo -u postgres psql -d {{ db }}

# Run a SQL statement against a database
query sql db=db_name:
    #!/usr/bin/env bash
    set -euo pipefail
    sudo -u postgres psql -d {{ db }} -v ON_ERROR_STOP=1 -c {{ quote(sql) }}

# Delete today's puzzle, useful for local dev
@clear-today:
    #!/usr/bin/env bash
    psql "$DATABASE_URL" -c "DELETE FROM mini_crossword_puzzles WHERE date = CURRENT_DATE;"

# Run SQL from stdin (for multi-line statements or .sql files)
sql db=db_name:
    #!/usr/bin/env bash
    set -euo pipefail
    sudo -u postgres psql -d {{ db }} -v ON_ERROR_STOP=1

# Ensure db::drop is only referenced in just/db.just and just/preview.just
check-drop-usage:
    #!/usr/bin/env bash
    set -euo pipefail
    violations=$(grep -rlE --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=target --exclude-dir=.output "db::drop([[:space:]]|\"|$)" . \
        | grep -v -E '^\./just/(db|preview)\.just$' || true)
    if [ -n "$violations" ]; then
        echo "FAIL: db::drop referenced outside just/db.just and just/preview.just:" >&2
        echo "$violations" >&2
        exit 1
    fi
    echo "OK: db::drop confined to just/db.just and just/preview.just"

# Install the pinned Open English WordNet WNDB export unless that exact pin is present
install-wordnet:
    #!/usr/bin/env bash
    set -euo pipefail
    if [[ ! "{{ oewn_sha256 }}" =~ ^[0-9a-f]{64}$ ]]; then
        echo "[error] Set oewn_sha256 in just/config.just" >&2
        exit 1
    fi
    SUDO=""
    [ "$(id -u)" -eq 0 ] || SUDO="sudo"
    DEST="{{ wordnet_dir }}"
    STAMP="$DEST/.oewn-ref"
    if [[ -f "$STAMP" && "$(cat "$STAMP")" == "{{ oewn_ref }}-{{ oewn_sha256 }}" ]]; then
        echo "[skip] OEWN already at {{ oewn_ref }}"
        exit 0
    fi
    if ! command -v wget >/dev/null || ! command -v unzip >/dev/null; then
        $SUDO apt-get update -qq
        $SUDO apt-get install -y -qq wget unzip
    fi
    for tool in wget unzip sha256sum; do
        command -v "$tool" >/dev/null || { echo "[error] $tool is required" >&2; exit 1; }
    done
    TMP="$(mktemp -d)"
    trap 'rm -rf "$TMP"' EXIT
    wget -O "$TMP/oewn.zip" "{{ oewn_url }}"
    echo "{{ oewn_sha256 }}  $TMP/oewn.zip" | sha256sum -c -
    $SUDO install -d "$DEST"
    $SUDO unzip -o -j "$TMP/oewn.zip" -d "$DEST"
    echo "{{ oewn_ref }}-{{ oewn_sha256 }}" | $SUDO tee "$STAMP" >/dev/null
    $SUDO touch "$DEST/.oewn-refresh-needed"
    echo "[done] OEWN {{ oewn_ref }} installed at $DEST"

# Install the SCOWL tier lists used for popularity and proper-noun classification
install-scowl:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ -f /usr/share/dict/scowl/english-words.10 ]; then
        echo "[skip] SCOWL already present"
        exit 0
    fi
    apt-get install -y -qq scowl
