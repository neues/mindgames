# LLM server setup and management
set working-directory := '..'
set dotenv-load
import 'config.just'

# Build llama-server at the pinned llama_ref unless that exact ref is already installed
install:
    #!/usr/bin/env bash
    set -euo pipefail
    STAMP="{{ llama_bin_path }}.ref"
    if [[ -x "{{ llama_bin_path }}" && "$(cat "${STAMP}" 2>/dev/null || true)" == "{{ llama_ref }}" ]]; then
        echo "[skip] llama-server already at {{ llama_ref }}"
        exit 0
    fi

    echo "[install] Building llama-server at {{ llama_ref }}..."
    mkdir -p "$(dirname '{{ llama_bin_path }}')" "$(dirname '{{ llama_src_dir }}')"
    if [[ ! -d "{{ llama_src_dir }}/.git" ]]; then
        git init "{{ llama_src_dir }}"
        git -C "{{ llama_src_dir }}" remote add origin https://github.com/ggml-org/llama.cpp.git
    fi
    git -C "{{ llama_src_dir }}" fetch --depth 1 origin "{{ llama_ref }}"
    git -C "{{ llama_src_dir }}" checkout --force FETCH_HEAD
    # Remove untracked files from previous refs, including stale headers and build artifacts
    git -C "{{ llama_src_dir }}" clean -ffdx

    cd "{{ llama_src_dir }}"
    # Minimal non-empty asset tree embedded via the pre-built-assets path; server runs with --no-webui
    mkdir -p tools/ui/dist
    for f in index.html manifest.webmanifest sw.js build.json version.json bundle.js bundle.css workbox.js; do
        printf 'placeholder\n' > "tools/ui/dist/$f"
    done

    cmake -B build -DBUILD_SHARED_LIBS=OFF -DLLAMA_BUILD_SERVER=ON -DLLAMA_BUILD_UI=OFF -DLLAMA_USE_PREBUILT_UI=OFF -DLLAMA_LLGUIDANCE=ON
    cmake --build build --config Release --target llama-server -j"{{ llama_max_concurrent_build_jobs }}"

    install -m 0755 build/bin/llama-server "{{ llama_bin_path }}.new"
    mv -f "{{ llama_bin_path }}.new" "{{ llama_bin_path }}"
    echo "{{ llama_ref }}" > "${STAMP}"
    echo "[done] llama-server {{ llama_ref }} installed at {{ llama_bin_path }}"

# Download the generation (Qwen) and decision (Laya) models if missing
download-model:
    #!/usr/bin/env bash
    set -euo pipefail
    mkdir -p "{{ model_path }}"

    if [[ -f "{{ llm_model_path }}" ]]; then
        echo "[skip] Generation model already present at {{ llm_model_path }}"
    else
        echo "[download] Fetching generation model to {{ llm_model_path }}..."
        if ! wget --show-progress -O "{{ llm_model_path }}" "{{ llm_model_url }}"; then
            echo "[error] Generation model download failed"
            rm -f "{{ llm_model_path }}"
            exit 1
        fi
        echo "[done] Generation model downloaded"
    fi

    if [[ -f "{{ decision_model_path }}" ]]; then
        echo "[skip] Decision model already present at {{ decision_model_path }}"
    else
        echo "[download] Fetching decision model to {{ decision_model_path }}..."
        if ! wget --show-progress -O "{{ decision_model_path }}" "{{ decision_model_url }}"; then
            echo "[error] Decision model download failed"
            rm -f "{{ decision_model_path }}"
            exit 1
        fi
        echo "[done] Decision model downloaded"
    fi

# Stop any existing llama-server on the configured port
stop:
    #!/usr/bin/env bash
    set -euo pipefail
    if lsof -ti:"{{ llama_port }}" &>/dev/null; then
        echo "[stop] Stopping existing llama-server on port {{ llama_port }}..."
        lsof -ti:"{{ llama_port }}" -sTCP:LISTEN | xargs kill
        sleep 2
        echo "[done] Server stopped"
    else
        echo "[skip] No llama-server running on port {{ llama_port }}"
    fi

# Start llama-server in router mode
start:
    #!/usr/bin/env bash
    set -euo pipefail
    if lsof -ti:"{{ llama_port }}" &>/dev/null; then
        echo "[stop] Stopping existing llama-server on port {{ llama_port }}..."
        lsof -ti:"{{ llama_port }}" -sTCP:LISTEN | xargs kill
        sleep 2
    fi

    MODEL_DIR="{{ model_path }}"
    echo "[start] Launching llama-server router on port {{ llama_port }}..."
    nohup "{{ llama_bin_path }}" \
        --models-dir "${MODEL_DIR}" \
        --host 0.0.0.0 \
        --port "{{ llama_port }}" \
        --ctx-size 2048 \
        --n-gpu-layers 0 \
        --models-max 1 \
        --no-webui \
        > "${MODEL_DIR}/llama-server.log" 2>&1 &

    echo "[wait] Waiting for server to accept connections..."
    for i in {1..30}; do
        if curl -sf "http://127.0.0.1:{{ llama_port }}/models" &>/dev/null; then
            echo "[ready] Router is up"
            break
        fi
        if [[ $i -eq 30 ]]; then
            echo "[error] Server failed to start. Check ${MODEL_DIR}/llama-server.log"
            cat "${MODEL_DIR}/llama-server.log"
            exit 1
        fi
        sleep 1
    done

    echo ""
    echo "=== LLM Setup Complete ==="
    echo "Endpoint: http://127.0.0.1:{{ llama_port }}/v1/chat/completions"
    echo "Logs:     ${MODEL_DIR}/llama-server.log"

# Restart the llama-server
restart: stop start

# Full setup: install, download models, start server
setup: install download-model start

# Setup for Docker mode: install and download only (no server launch)
setup-docker: stop install download-model
