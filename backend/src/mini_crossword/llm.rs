use mindgames::config::LLM_MODEL;
use reqwest::Client;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use tokio::time::{Duration, sleep};
// use std::fmt::Write;

/// # Panics
/// Panics if `HOME` is not set
pub fn models_dir() -> PathBuf {
    PathBuf::from(std::env::var("HOME").expect("HOME must be set"))
        .join(".local/share/llama-models")
}

/// # Panics
/// Panics if `HOME` is not set
pub fn llm_model_path() -> PathBuf {
    models_dir().join(LLM_MODEL)
}

pub fn llama_bin_path() -> PathBuf {
    PathBuf::from(std::env::var("HOME").expect("HOME must be set")).join(".local/bin/llama-server")
}

/// Builds an HTTP client with a finite request timeout so a stalled router fails fast
///
/// # Panics
/// Panics if the HTTP client cannot be built
pub fn http_client() -> Client {
    Client::builder()
        .timeout(Duration::from_secs(30))
        .build()
        .expect("failed to build HTTP client")
}

#[derive(Debug)]
pub enum HintError {
    Network(reqwest::Error),
    LlmStartup(String),
}

impl std::fmt::Display for HintError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            HintError::Network(e) => write!(f, "Network error: {e}"),
            HintError::LlmStartup(e) => write!(f, "LLM startup failed: {e}"),
        }
    }
}

impl std::error::Error for HintError {}

impl From<reqwest::Error> for HintError {
    fn from(err: reqwest::Error) -> Self {
        HintError::Network(err)
    }
}

fn derive_model_id(model_path: &str) -> Result<String, HintError> {
    let filename = Path::new(model_path)
        .file_name()
        .ok_or_else(|| HintError::LlmStartup(format!("model path has no file name: {model_path}")))?
        .to_string_lossy()
        .into_owned();

    Ok(filename
        .strip_suffix(".gguf")
        .map(str::to_string)
        .unwrap_or(filename))
}

pub struct LlmGuard {
    port: u16,
    child: tokio::process::Child,
    model_id: String,
}

impl LlmGuard {
    pub fn port(&self) -> u16 {
        self.port
    }

    pub fn model_id(&self) -> &str {
        &self.model_id
    }

    /// Loads a model on the router; with --models-max 1 this evicts the current one
    ///
    /// # Errors
    /// Returns `HintError` if the model cannot be loaded on the router
    pub async fn load_model(&self, model_id: &str) -> Result<(), HintError> {
        let client = http_client();
        Self::ensure_loaded(&client, self.port, model_id).await
    }

    /// Unloads a model from the router to free RAM
    pub async fn unload_model(&self, model_id: &str) {
        tracing::info!("Unloading model '{model_id}' to free RAM...");
        let client = http_client();
        let _ = client
            .post(format!("http://127.0.0.1:{}/models/unload", self.port))
            .json(&serde_json::json!({ "model": model_id }))
            .send()
            .await;
    }

    /// Reads the router's reported status for our model, or None if unlisted/unreachable.
    async fn model_status(client: &Client, port: u16, model_id: &str) -> Option<String> {
        let resp = client
            .get(format!("http://127.0.0.1:{port}/models"))
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let json: serde_json::Value = resp.json().await.ok()?;
        json["data"]
            .as_array()?
            .iter()
            .find(|m| m["id"].as_str() == Some(model_id))
            .and_then(|m| m["status"]["value"].as_str())
            .map(str::to_string)
    }

    /// Unloads any resident model other than `keep` so RAM is freed before the next load.
    async fn evict_other_models(client: &Client, port: u16, keep: &str) {
        let Ok(resp) = client
            .get(format!("http://127.0.0.1:{port}/models"))
            .send()
            .await
        else {
            return;
        };
        let Ok(json) = resp.json::<serde_json::Value>().await else {
            return;
        };
        if let Some(data) = json["data"].as_array() {
            for m in data {
                let id = m["id"].as_str().unwrap_or("");
                let status = m["status"]["value"].as_str().unwrap_or("");
                if id != keep && status == "loaded" {
                    tracing::info!("Evicting '{id}' before loading '{keep}'");
                    let _ = client
                        .post(format!("http://127.0.0.1:{port}/models/unload"))
                        .json(&serde_json::json!({ "model": id }))
                        .send()
                        .await;
                }
                for _ in 0..30 {
                    if Self::model_status(client, port, id).await.as_deref() != Some("loaded") {
                        break;
                    }
                    sleep(Duration::from_secs(1)).await;
                }
            }
        }
    }

    async fn wait_until_loaded(
        client: &Client,
        port: u16,
        model_id: &str,
    ) -> Result<(), HintError> {
        for i in 0..90 {
            if Self::model_status(client, port, model_id).await.as_deref() == Some("loaded") {
                tracing::info!("Model '{model_id}' is loaded and ready for inference");
                return Ok(());
            }
            sleep(Duration::from_secs(1)).await;
            if i > 0 && i % 10 == 0 {
                tracing::info!("Model still loading... ({i}s)");
            }
        }
        Err(HintError::LlmStartup(format!(
            "Model '{model_id}' did not reach 'loaded' within 90 seconds"
        )))
    }

    /// Ensures the model is loaded, retrying transient failures before erroring.
    async fn ensure_loaded(client: &Client, port: u16, model_id: &str) -> Result<(), HintError> {
        if Self::model_status(client, port, model_id).await.as_deref() == Some("loaded") {
            tracing::info!("Model '{model_id}' is already loaded.");
            return Ok(());
        }

        Self::evict_other_models(client, port, model_id).await;

        let mut last_err = HintError::LlmStartup(format!("load failed for '{model_id}'"));
        for attempt in 1..=3 {
            tracing::info!("Requesting /models/load for '{model_id}' (attempt {attempt})");
            let result = async {
                let resp = client
                    .post(format!("http://127.0.0.1:{port}/models/load"))
                    .json(&serde_json::json!({ "model": model_id }))
                    .send()
                    .await
                    .map_err(HintError::Network)?;

                if !resp.status().is_success() {
                    let status = resp.status();
                    let body = resp.text().await.unwrap_or_default();
                    return Err(HintError::LlmStartup(format!(
                        "Failed to load model '{model_id}' ({status}): {body}"
                    )));
                }

                Self::wait_until_loaded(client, port, model_id).await
            }
            .await;

            match result {
                Ok(()) => return Ok(()),
                Err(e) => {
                    tracing::warn!("Load attempt {attempt} for '{model_id}' failed: {e}");
                    last_err = e;
                    sleep(Duration::from_secs(2)).await;
                }
            }
        }
        Err(last_err)
    }

    /// Spawns llama-server in router mode over the model's directory.
    async fn spawn_server(
        client: &Client,
        bin_path: &str,
        model_path: &str,
        port: u16,
    ) -> Result<tokio::process::Child, HintError> {
        let models_dir = Path::new(model_path).parent().ok_or_else(|| {
            HintError::LlmStartup(format!("model path has no parent directory: {model_path}"))
        })?;
        let model_id = derive_model_id(model_path)?;

        tracing::info!("LLM router not reachable on port {port}, starting it...");
        tracing::info!(
            "Using binary: '{bin_path}' with models dir: '{}'",
            models_dir.display()
        );

        let mut cmd = tokio::process::Command::new(bin_path);
        cmd.arg("--models-dir")
            .arg(models_dir)
            .arg("--host")
            .arg("127.0.0.1")
            .arg("--port")
            .arg(port.to_string())
            .arg("--ctx-size")
            .arg("2048")
            .arg("--batch-size")
            .arg("2048")
            .arg("--ubatch-size")
            .arg("2048")
            .arg("--n-gpu-layers")
            .arg("0")
            .arg("--models-max")
            .arg("1")
            .arg("--no-webui")
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);

        let mut child = cmd
            .spawn()
            .map_err(|e| HintError::LlmStartup(format!("Failed to spawn llama-server: {e}")))?;

        for attempt in 1..=9 {
            sleep(Duration::from_secs(10)).await;

            // Early exit if the child process crashed (e.g., missing .so file)
            if let Some(status) = child.try_wait().expect("Failed to check child status") {
                child.kill().await.ok();
                return Err(HintError::LlmStartup(format!(
                    "Server exited immediately with status: {status}"
                )));
            }

            if client
                .get(format!("http://127.0.0.1:{port}/models"))
                .send()
                .await
                .is_ok_and(|resp| resp.status().is_success())
            {
                tracing::info!("LLM router is up on port {port}");
                break;
            }

            tracing::info!("LLM router starting... ({}s)", attempt * 10);
        }

        // Wait for the router to discover the model in --models-dir
        tracing::info!("Waiting for router to discover model '{model_id}'...");
        for i in 0..60 {
            if Self::model_status(client, port, &model_id).await.is_some() {
                tracing::info!("Router has discovered model '{model_id}'");
                return Ok(child);
            }
            sleep(Duration::from_secs(1)).await;
            if i > 0 && i % 10 == 0 {
                tracing::info!("Still waiting for router to index models... ({i}s)");
            }
        }

        child.kill().await.ok();
        Err(HintError::LlmStartup(format!(
            "Router did not discover model '{model_id}' within 60s. Check --models-dir contains the model file."
        )))
    }

    /// # Errors
    /// Returns `HintError` if the port is already serving, the router cannot be
    /// spawned, or the model cannot be loaded
    pub async fn new(bin_path: &str, model_path: &str, port: u16) -> Result<Self, HintError> {
        let client = http_client();
        let model_id = derive_model_id(model_path)?;

        if let Ok(resp) = client
            .get(format!("http://127.0.0.1:{port}/models"))
            .send()
            .await
        {
            let status = resp.status();
            return Err(HintError::LlmStartup(format!(
                "Port {port} is already serving ({status} for GET /models). \
                 The backend starts its own router; stop whatever holds this port."
            )));
        }

        let child = Self::spawn_server(&client, bin_path, model_path, port).await?;
        Self::ensure_loaded(&client, port, &model_id).await?;

        Ok(Self {
            port,
            child,
            model_id,
        })
    }

    pub async fn shutdown(mut self) {
        tracing::info!("Unloading model '{}' to free RAM...", self.model_id);
        let client = http_client();

        let _ = client
            .post(format!("http://127.0.0.1:{}/models/unload", self.port))
            .json(&serde_json::json!({ "model": &self.model_id }))
            .send()
            .await;

        tracing::info!("Shutting down LLM server process...");
        let _ = self.child.kill().await;
        let _ = self.child.wait().await;
    }
}

/// # Errors
/// Returns `reqwest::Error` if the template or completion request fails
pub async fn query_llm(
    client: &reqwest::Client,
    port: u16,
    model_path: &str,
    prompt: &str,
    max_tokens: u32,
    temperature: f32,
    word: &str,
) -> Result<String, reqwest::Error> {
    let _ = word;
    // using llguidance to ensure output does not contain word resulted in output
    // where word was given away; either spelled wrong or output with spaces, and subsequently
    // not caught by is_basic_valid. Disabled for now.
    // Case-insensitive character class for the answer word (derivre rejects (?i:...) groups).
    // let word_ci = word.chars().fold(String::new(), |mut acc, c| {
    //     let lo = c.to_lowercase().next().unwrap_or(c);
    //     let hi = c.to_uppercase().next().unwrap_or(c);
    //     let _ = write!(acc, "[{lo}{hi}]");
    //     acc
    // });
    // let grammar =
    //     format!("%llguidance {{}}\nstart: CLUE\nCLUE: /(?s:.*)/ & ~/(?s:.*){word_ci}(?s:.*)/");

    // Render the chat template to a raw prompt
    let tmpl: serde_json::Value = client
        .post(format!("http://127.0.0.1:{port}/apply-template"))
        .json(&serde_json::json!({
            "model": model_path,
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "add_generation_prompt": true,
            "chat_template_kwargs": {"enable_thinking": false}
        }))
        .send()
        .await?
        .json()
        .await?;
    let full_prompt = tmpl["prompt"].as_str().unwrap_or(prompt);

    // Generate via /completion, which would enforce the llguidance grammar if it was effective and not commented out
    let json: serde_json::Value = client
        .post(format!("http://127.0.0.1:{port}/completion"))
        .json(&serde_json::json!({
            "model": model_path,
            "prompt": full_prompt,
            "n_predict": max_tokens,
            "temperature": temperature,
            // "top_p": 0.8, // keep smallest top set whose cumulative probability reaches x
            // "top_k": 20, // keep x highest-probability tokens
            // "min_p": 0.0, // discard tokens below min_p x p_max
            // "presence_penalty": 1.5,
            "frequency_penalty": 0.5,
            // "grammar": grammar,
        }))
        .send()
        .await?
        .json()
        .await?;

    Ok(json["content"].as_str().unwrap_or("").to_string())
}
