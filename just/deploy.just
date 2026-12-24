# Docker and Debian CT deployment
set working-directory := '..'
import 'config.just'

export PATH := env("HOME") + "/.cargo/bin:" + env("HOME") + "/.local/share/pnpm/bin:" + env("PATH")
export PNPM_HOME := env("HOME") + "/.local/share/pnpm"
export DEBIAN_FRONTEND := "noninteractive"
export SQLX_OFFLINE := "true"

# Emit Docker Compose interpolation variables from config.just
docker-env:
    @echo "export WORDNET_DIR={{ wordnet_dir }}"

# Full deploy
ct: provision toolchain js-deps setup-and-build db-init env db-setup units nginx restart verify

# System packages
provision:
    #!/usr/bin/env bash
    set -euo pipefail
    apt-get update -qq
    apt-get install -y -qq curl git build-essential cmake postgresql just nginx scowl wget unzip jq

# Rust, sqlx-cli, pnpm. install if missing
toolchain:
    #!/usr/bin/env bash
    set -euo pipefail
    if ! command -v cargo &>/dev/null; then
        curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
    fi
    if ! command -v sqlx &>/dev/null; then
        cargo install sqlx-cli --no-default-features --features postgres
    fi
    if ! command -v sccache &>/dev/null; then
        cargo install sccache --locked
    fi
    PNPM_PIN=$(jq -r '.devEngines.packageManager.version' package.json)
    if ! command -v pnpm &>/dev/null || [ "$(cd "$HOME" && pnpm --version)" != "$PNPM_PIN" ]; then
        curl -fsSL https://get.pnpm.io/install.sh | PNPM_VERSION="$PNPM_PIN" sh -
    fi

# Node version + JS dependencies
js-deps:
    #!/usr/bin/env bash
    set -euo pipefail
    NODE_VERSION=$(tr -d 'v\r\n ' < .nvmrc)
    pnpm runtime set node "$NODE_VERSION" -g
    node --version
    pnpm install

# Setup and Build
setup-and-build:
    #!/usr/bin/env bash
    set -euo pipefail
    just setup
    just setup-llm
    just build

# Postgres role, database, password
db-init instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    sudo systemctl enable --now postgresql
    sleep 2
    just db::create "$DB_NAME"

# .env. preserves SESSION_SECRET and ENVIRONMENT across runs
env instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    cd "$DIR"
    CT_IP=$(hostname -I | awk '{print $1}')
    APP_URL="${APP_URL:-http://${CT_IP}}"
    SESSION_SECRET=$(grep -s '^SESSION_SECRET=' .env | cut -d= -f2- || echo "")
    if [ -z "$SESSION_SECRET" ]; then
        SESSION_SECRET=$(openssl rand -hex 32)
    fi
    ENVIRONMENT_VAL=$(grep -s '^ENVIRONMENT=' .env | cut -d= -f2- || echo "")
    if [ -z "$ENVIRONMENT_VAL" ]; then
        ENVIRONMENT_VAL="production"
    fi
    cat > .env << EOF
    # Database
    POSTGRES_DB=${DB_NAME}
    POSTGRES_USER=${DB_USER}
    POSTGRES_PASSWORD=${DB_PASS}
    DATABASE_URL=postgres://${DB_USER}:${DB_PASS}@localhost/${DB_NAME}

    # App Configuration
    APP_URL=${APP_URL}
    SESSION_SECRET=${SESSION_SECRET}

    # Environment
    ENVIRONMENT=${ENVIRONMENT_VAL}

    # LLM (generated from just/config.just — edit there, not here)
    LLAMA_PORT=${LLAMA_PORT}
    EOF
    chmod 600 .env

# Migrations, seed, dev user
db-setup refresh="0" instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    cd "$DIR"
    export DATABASE_URL="postgres://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}"
    echo "db-setup: instance={{ instance }} DB_NAME=$DB_NAME DATABASE_URL=$DATABASE_URL"
    just db::install-wordnet
    just db::install-scowl
    just db::migrate "$DIR"
    just db::seed {{ refresh }} "$DIR"
    ENVIRONMENT_VAL=$(grep -s '^ENVIRONMENT=' .env | cut -d= -f2- || echo "")
    if [ "$ENVIRONMENT_VAL" = "staging" ] || [ "$ENVIRONMENT_VAL" = "development" ]; then
        just db::dev-user "$DB_NAME" || true
    fi

# systemd template units and per-instance drop-in
units instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    sudo cp deploy/systemd/mindgames-backend@.service /etc/systemd/system/
    sudo cp deploy/systemd/mindgames-frontend@.service /etc/systemd/system/
    sudo mkdir -p "/etc/systemd/system/mindgames-backend@{{ instance }}.service.d" "/etc/systemd/system/mindgames-frontend@{{ instance }}.service.d"
    sudo tee "/etc/systemd/system/mindgames-backend@{{ instance }}.service.d/override.conf" > /dev/null << EOF
    [Service]
    WorkingDirectory=${DIR}/backend
    EnvironmentFile=${DIR}/.env
    Environment=SERVER_ADDRESS=0.0.0.0:${BACKEND_PORT}
    ExecStart=
    ExecStart=${DIR}/backend/target/release/mindgames
    EOF
    sudo tee "/etc/systemd/system/mindgames-frontend@{{ instance }}.service.d/override.conf" > /dev/null << EOF
    [Service]
    WorkingDirectory=${DIR}/frontend
    EnvironmentFile=${DIR}/.env
    Environment=HOST=0.0.0.0
    Environment=PORT=${FRONTEND_PORT}
    Environment=BACKEND_INTERNAL_URL=http://127.0.0.1:${BACKEND_PORT}
    ExecStart=
    ExecStart=/root/.local/share/pnpm/bin/node .output/server/index.mjs
    EOF
    sudo systemctl daemon-reload

# nginx
nginx:
    #!/usr/bin/env bash
    set -euo pipefail
    cat > /etc/nginx/sites-available/mindgames << 'EOF'
    server {
        listen 80;
        server_name _;

        location /api/ {
            proxy_pass http://127.0.0.1:{{ backend_port }}/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        location / {
            proxy_pass http://127.0.0.1:{{ frontend_port }};
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
    EOF
    sudo ln -sf /etc/nginx/sites-available/mindgames /etc/nginx/sites-enabled/
    sudo rm -f /etc/nginx/sites-enabled/default
    sudo nginx -t
    sudo systemctl reload nginx

# Restart
restart instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    sudo systemctl enable "mindgames-backend@{{ instance }}.service" "mindgames-frontend@{{ instance }}.service"
    sudo systemctl restart "mindgames-backend@{{ instance }}.service" "mindgames-frontend@{{ instance }}.service"

verify instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    sleep 5
    echo "mindgames-backend@{{ instance }}: $(systemctl is-active mindgames-backend@{{ instance }}.service || true)"
    echo "mindgames-frontend@{{ instance }}: $(systemctl is-active mindgames-frontend@{{ instance }}.service || true)"
    echo "nginx: $(systemctl is-active nginx.service || true)"
    CT_IP=$(hostname -I | awk '{print $1}')
    echo "Access app at: ${APP_URL:-http://${CT_IP}}"

# Emit shell variables for an instance
derive instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "{{ instance }}" = "staging" ]; then
        echo "DIR=$(pwd)"
        echo "DB_NAME={{ db_name }}"
        echo "BACKEND_PORT={{ backend_port }}"
        echo "FRONTEND_PORT={{ frontend_port }}"
    else
        n="{{ instance }}"
        n="${n#pr-}"
        echo "DIR={{ pr_dir_prefix }}${n}"
        echo "DB_NAME={{ pr_db_prefix }}${n}"
        echo "BACKEND_PORT=$(( {{ pr_backend_base }} + n ))"
        echo "FRONTEND_PORT=$(( {{ pr_frontend_base }} + n ))"
        echo "APP_URL=https://pr-${n}.{{ preview_domain }}"
    fi
    echo "DB_USER={{ db_user }}"
    echo "DB_PASS={{ db_pass }}"
    echo "LLAMA_PORT={{ llama_port }}"

# Build frontend for an instance
build-frontend instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    echo "Building frontend..."
    cd "$DIR/frontend"
    pnpm build

# Build backend for an instance
build-backend instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"
    echo "Building backend (release)..."
    cd "$DIR/backend"
    if command -v sccache &>/dev/null; then
        export RUSTC_WRAPPER=sccache
        export CARGO_INCREMENTAL=0
    fi
    cargo build --release

# Build frontend and backend for an instance
build instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    just deploy::build-frontend {{ instance }}
    just deploy::build-backend {{ instance }}

# Post-deploy health check: HTTP up, llama runnable, model files present
healthcheck instance="staging":
    #!/usr/bin/env bash
    set -euo pipefail
    eval "$(just deploy::derive {{ instance }})"

    wait_http() {
        local url="$1"
        for _ in $(seq 1 30); do
            if curl -fsS "$url" > /dev/null 2>&1; then
                echo "[health] OK $url"
                return 0
            fi
            sleep 1
        done
        echo "[health] FAIL $url" >&2
        return 1
    }

    wait_http "http://127.0.0.1:${BACKEND_PORT}/"
    wait_http "http://127.0.0.1:${FRONTEND_PORT}/"

    echo "[health] llama-server binary"
    test -x "{{ llama_bin_path }}"
    "{{ llama_bin_path }}" --version > /dev/null

    echo "[health] generation model"
    test -f "{{ llm_model_path }}"

    echo "[health] decision model"
    test -f "{{ decision_model_path }}"

    echo "[health] all checks passed"

# Prod health check (Docker host): backend 3001, frontend 3002, binary + models on host
healthcheck-prod:
    #!/usr/bin/env bash
    set -euo pipefail

    wait_http() {
        local url="$1"
        for _ in $(seq 1 30); do
            if curl -fsS "$url" > /dev/null 2>&1; then
                echo "[health] OK $url"
                return 0
            fi
            sleep 1
        done
        echo "[health] FAIL $url" >&2
        return 1
    }

    wait_http "http://127.0.0.1:3001/"
    wait_http "http://127.0.0.1:3002/"

    echo "[health] llama-server binary"
    test -x "{{ llama_bin_path }}"
    "{{ llama_bin_path }}" --version > /dev/null

    echo "[health] generation model"
    test -f "{{ llm_model_path }}"

    echo "[health] decision model"
    test -f "{{ decision_model_path }}"

    router="http://127.0.0.1:${LLAMA_PORT:-8081}"
    gen_id="$(basename "{{ llm_model_path }}" .gguf)"
    dec_id="$(basename "{{ decision_model_path }}" .gguf)"
    current=""

    unload_model() {
        local id="$1"
        curl -fsS -X POST "$router/models/unload?wait=1" \
            -H 'Content-Type: application/json' \
            -d "{\"model\":\"$id\"}" > /dev/null
        current=""
        echo "[health] unloaded $id"
    }

    cleanup() {
        if [ -n "$current" ]; then
            curl -fsS -X POST "$router/models/unload?wait=1" \
                -H 'Content-Type: application/json' \
                -d "{\"model\":\"$current\"}" > /dev/null 2>&1 || true
        fi
    }
    trap cleanup EXIT

    wait_http "$router/health"

    load_model() {
        local id="$1" state
        current="$id"
        curl -fsS -X POST "$router/models/load" \
            -H 'Content-Type: application/json' \
            -d "{\"model\":\"$id\"}" > /dev/null
        for _ in $(seq 1 60); do
            state=$(curl -fsS "$router/models" \
                | jq -r --arg id "$id" '.data[] | select(.id == $id) | "\(.status.value) \(.status.failed // false)"')
            case "$state" in
                "loaded false") echo "[health] loaded $id"; return 0 ;;
                *"true") echo "[health] FAIL load $id" >&2; return 1 ;;
            esac
            sleep 1
        done
        echo "[health] FAIL timeout loading $id" >&2
        return 1
    }

    probe() {
        local label="$1" url="$2" payload="$3" filter="$4" tmp code
        tmp=$(mktemp)
        code=$(curl -sS -o "$tmp" -w '%{http_code}' \
            -H 'Content-Type: application/json' -d "$payload" "$url" || echo 000)
        if [ "$code" != 200 ] || ! jq -e "$filter" "$tmp" > /dev/null; then
            echo "[health] FAIL $label (HTTP $code)" >&2
            cat "$tmp" >&2
            rm -f "$tmp"
            return 1
        fi
        rm -f "$tmp"
        echo "[health] OK $label"
    }

    echo "[health] generation model load / infer / unload"
    load_model "$gen_id"
    probe "generation inference" "$router/v1/chat/completions" \
        "{\"model\":\"$gen_id\",\"messages\":[{\"role\":\"user\",\"content\":\"ping\"}],\"max_tokens\":1}" \
        '.choices | length > 0'
    unload_model "$gen_id"

    echo "[health] decision model load / infer / unload"
    load_model "$dec_id"
    probe "decision inference" "$router/v1/systemone" \
        "{\"model\":\"$dec_id\",\"state\":\"ping\",\"questions\":{\"ok\":{\"type\":\"noul\",\"instructions\":\"Is this a ping?\"}}}" \
        '.answers.ok.noul | type == "number"'
    unload_model "$dec_id"

    echo "[health] router idle"
    curl -fsS "$router/models" \
        | jq -e '[.data[] | select(.status.value == "loaded")] | length == 0' > /dev/null

    echo "[health] all checks passed"
