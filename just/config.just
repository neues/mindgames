# Staging database
db_name := "mindgames_local"
db_user := "root"
db_pass := "staging_db_password"

# Staging service ports
backend_port := "3001"
frontend_port := "3000"
llama_port := "8081"

# PR instance bases and naming
pr_backend_base := "3000"
pr_frontend_base := "5100"
pr_dir_prefix := "/opt/mindgames/pr-"
pr_db_prefix := "mindgames_pr_"

# Preview routing and source repository
preview_domain := env("PREVIEW_DOMAIN", "preview.mydomain")
repo := "github.com/neues/mindgames"
base_dir := "/opt/mindgames"

# LLM Models
model_path := home_directory() / ".local/share/llama-models"

# Generation model (Qwen)
llm_model := "Qwen3-1.7B-Q8_0.gguf"
llm_model_url := "https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/resolve/main/" + llm_model

# Decision model
decision_model := "vllm-d3-edge-Q8_0.gguf"
decision_model_url := "https://huggingface.co/ggml-org/vllm-d3-edge-GGUF/resolve/main/" + decision_model
#decision_model := "d1-omni-600M-Q8_0.gguf"
#decision_model_url := "https://huggingface.co/LiquidAI/d1-omni-600M-GGUF/resolve/main/" + decision_model
#decision_model := "Julia-1-Q8_0.gguf"
#decision_model_url := "https://huggingface.co/ggml-org/Julia-1-GGUF/resolve/main/" + decision_model
#decision_model := "Laya-Q8_0.gguf"
#decision_model_url := "https://huggingface.co/ggml-org/Laya-GGUF/resolve/main/" + decision_model

# Derived model paths
llm_model_path := model_path / llm_model
decision_model_path := model_path / decision_model

# llama-server binary and source — fixed locations, no env overrides
llama_bin_path := home_directory() / ".local/bin/llama-server"
llama_src_dir := home_directory() / ".local/src/llama.cpp"

# llama.cpp build pin and parallelism (used by llm::install)
llama_ref := "abca6920035ed77c1d80eaf23d066e9d3a7c5b23"
llama_max_concurrent_build_jobs := "2"

# Open English WordNet (WNDB export) — installed by db::install-wordnet
wordnet_dir := "/usr/share/wordnet"
oewn_ref := "2025-edition"
oewn_url := "https://github.com/globalwordnet/english-wordnet/releases/download/2025-edition/english-wordnet-2025-index.sense-fixed.zip"
oewn_sha256 := "38b16326159f51853626b7d24a44c453fa88ab33f06fce5ec8fc5996d1c2be93"
