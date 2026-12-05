# PR preview environments
set working-directory := '..'
set dotenv-load
import 'config.just'

export PATH := env("HOME") + "/.cargo/bin:" + env("HOME") + "/.local/share/pnpm/bin:" + env("PATH")
export PNPM_HOME := env("HOME") + "/.local/share/pnpm"
export SQLX_OFFLINE := "true"

# Create PR preview environment
create pr sha:
    #!/usr/bin/env bash
    set -euo pipefail
    just preview::cleanup-orphans
    just preview::fetch {{ pr }} {{ sha }}
    eval "$(just deploy::derive pr-{{ pr }})"
    cd "$DIR"
    pnpm install --frozen-lockfile
    just deploy::build "pr-{{ pr }}"
    just db::drop "$DB_NAME"
    just deploy::db-init "pr-{{ pr }}"
    if [ ! -f "$DIR/.env" ]; then
        echo "ENVIRONMENT=staging" > "$DIR/.env"
    fi
    just deploy::env "pr-{{ pr }}"
    just deploy::db-setup "0" "pr-{{ pr }}"
    just deploy::units "pr-{{ pr }}"
    just preview::nginx {{ pr }}
    just deploy::restart "pr-{{ pr }}"
    just deploy::verify "pr-{{ pr }}"
    just llm::setup
    just deploy::healthcheck "pr-{{ pr }}"

# Clone or update the PR
fetch pr sha:
    #!/usr/bin/env bash
    set -euo pipefail
    : "${GITHUB_TOKEN:?GITHUB_TOKEN must be set}"
    eval "$(just deploy::derive pr-{{ pr }})"
    if [ -d "$DIR/.git" ]; then
        cd "$DIR"
        git remote set-url origin "https://x-access-token:${GITHUB_TOKEN}@{{ repo }}.git"
        git fetch origin
        git checkout -f "{{ sha }}"
        git clean -fd
    else
        rm -rf "$DIR"
        git clone "https://x-access-token:${GITHUB_TOKEN}@{{ repo }}.git" "$DIR"
        cd "$DIR"
        git checkout -f "{{ sha }}"
    fi

# nginx server block for PR preview
nginx pr:
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive pr-{{ pr }})"
    sudo tee "/etc/nginx/sites-available/preview-pr-{{ pr }}" > /dev/null << EOF
    server {
        listen 80;
        server_name pr-{{ pr }}.{{ preview_domain }};
        return 301 https://\$host\$request_uri;
    }

    server {
        listen 443 ssl;
        server_name pr-{{ pr }}.{{ preview_domain }};
        ssl_certificate /etc/nginx/certs/preview.crt;
        ssl_certificate_key /etc/nginx/certs/preview.key;

        location /api/ {
            proxy_pass http://127.0.0.1:${BACKEND_PORT}/;
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }

        location / {
            proxy_pass http://127.0.0.1:${FRONTEND_PORT};
            proxy_http_version 1.1;
            proxy_set_header Upgrade \$http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host \$host;
            proxy_cache_bypass \$http_upgrade;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }
    }
    EOF
    sudo ln -sf "/etc/nginx/sites-available/preview-pr-{{ pr }}" /etc/nginx/sites-enabled/
    sudo nginx -t
    sudo systemctl reload nginx

# Destroy a PR preview environment
destroy pr:
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive pr-{{ pr }})"
    sudo systemctl disable --now "mindgames-backend@pr-{{ pr }}.service" "mindgames-frontend@pr-{{ pr }}.service" 2>/dev/null || true
    sudo rm -f "/etc/systemd/system/mindgames-backend@pr-{{ pr }}.service.d/override.conf" "/etc/systemd/system/mindgames-frontend@pr-{{ pr }}.service.d/override.conf"
    sudo rmdir "/etc/systemd/system/mindgames-backend@pr-{{ pr }}.service.d" "/etc/systemd/system/mindgames-frontend@pr-{{ pr }}.service.d" 2>/dev/null || true
    sudo systemctl daemon-reload
    just db::drop "$DB_NAME"
    sudo rm -f "/etc/nginx/sites-enabled/preview-pr-{{ pr }}" "/etc/nginx/sites-available/preview-pr-{{ pr }}"
    sudo nginx -t
    sudo systemctl reload nginx
    rm -rf "$DIR"

# Remove nginx/systemd/DB leftovers for previews whose directory is gone
cleanup-orphans:
    #!/usr/bin/env bash
    set -euo pipefail
    for cfg in /etc/nginx/sites-available/preview-pr-*; do
        [ -e "$cfg" ] || continue
        pr=$(basename "$cfg" | sed 's/preview-pr-//')
        if [ ! -d "{{ pr_dir_prefix }}${pr}" ]; then
            sudo rm -f "$cfg" "/etc/nginx/sites-enabled/preview-pr-${pr}"
            sudo systemctl disable --now "mindgames-backend@pr-${pr}.service" "mindgames-frontend@pr-${pr}.service" 2>/dev/null || true
            sudo rm -f "/etc/systemd/system/mindgames-backend@pr-${pr}.service.d/override.conf" "/etc/systemd/system/mindgames-frontend@pr-${pr}.service.d/override.conf"
            sudo rmdir "/etc/systemd/system/mindgames-backend@pr-${pr}.service.d" "/etc/systemd/system/mindgames-frontend@pr-${pr}.service.d" 2>/dev/null || true
            just db::drop "{{ pr_db_prefix }}${pr}"
            echo "cleaned orphan pr-${pr}"
        fi
    done
    sudo systemctl daemon-reload
    sudo nginx -t && sudo systemctl reload nginx

# Sync production database into a PR preview database, then re-apply PR migrations
sync-to-preview pr prod_host db_container:
    #!/usr/bin/env bash
    set -euo pipefail
    [[ "{{ pr }}" =~ ^[0-9]+$ ]] || { echo "invalid pr number: {{ pr }}" >&2; exit 1; }
    eval "$(just deploy::derive pr-{{ pr }})"
    if [ -z "{{ prod_host }}" ] || [ -z "{{ db_container }}" ]; then
        echo "prod_host and db_container must not be empty (check PROD_HOST / PROD_DB_CONTAINER secrets)" >&2
        exit 1
    fi
    # Fresh target → full prod restore (schema + data) → apply PR migrations
    just db::drop "$DB_NAME"
    just db::create "$DB_NAME"
    just db::sync-from-prod "{{ prod_host }}" "{{ db_container }}" "$DB_NAME"
    just db::migrate "$DIR"
    just db::seed
    COUNT=$(sudo -u postgres psql -d "$DB_NAME" -Atc "SELECT count(*) FROM word_definitions")
    [ "$COUNT" -gt 0 ] || { echo "word_definitions empty after seed" >&2; exit 1; }
