use crate::auth::OidcClient;
use sqlx::PgPool;
use std::sync::Arc;
#[derive(Clone)]
pub struct AppState {
    pub pool: Arc<PgPool>,
    pub oidc_client: Option<Arc<OidcClient>>,
    #[allow(dead_code)] // Reserved for outbound HTTP requests
    pub http_client: reqwest::Client,
    pub llama_bin_path: String,
    pub llm_model_path: String,
    pub llama_port: u16,
}
