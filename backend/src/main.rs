use crate::types::AppState;
use axum::middleware;
use axum::{
    Router,
    http::Method,
    routing::{get, post, put},
};
use sqlx::PgPool;
use sqlx::postgres::PgPoolOptions;
use std::sync::Arc;
use tokio::net::TcpListener;
use tower_http::cors::CorsLayer;
mod auth;
mod gmlw;
mod mini_crossword;
mod scheduler;
mod types;
mod utils;

async fn connect_pool(database_url: &str) -> PgPool {
    let mut attempts = 0;
    loop {
        match PgPoolOptions::new()
            .max_connections(100)
            .connect(database_url)
            .await
        {
            Ok(pool) => return pool,
            Err(e) => {
                attempts += 1;
                assert!(
                    attempts < 10,
                    "failed to connect to database after {attempts} attempts: {e:?}"
                );
                tracing::warn!(
                    "database connection attempt {} failed, retrying in 2s: {:?}",
                    attempts,
                    e
                );
                tokio::time::sleep(std::time::Duration::from_secs(2)).await;
            }
        }
    }
}

fn llama_config() -> (String, String, u16) {
    let bin = mini_crossword::llm::llama_bin_path()
        .to_string_lossy()
        .into_owned();
    let model = mini_crossword::llm::llm_model_path()
        .to_string_lossy()
        .into_owned();
    let port: u16 = std::env::var("LLAMA_PORT")
        .unwrap_or_else(|_| "8081".to_string())
        .parse()
        .unwrap_or(8081);
    (bin, model, port)
}

fn spawn_schedulers(pool: Arc<PgPool>, bin: String, model: String, port: u16) {
    // GMLW Daily Word Scheduler (runs at 09:00 UTC)
    let gmlw_pool = pool.clone();
    tokio::spawn(async move {
        crate::scheduler::run_daily_scheduler(gmlw_pool, 9, 0, "GMLW", |pool, dates| async move {
            for date in dates {
                if let Err(e) = crate::gmlw::db::get_or_create_daily_word(&pool, date).await {
                    tracing::error!("scheduler: failed to ensure GMLW word for {}: {}", date, e);
                }
            }
        })
        .await;
    });

    // MINI crossword scheduler with the LLM config (runs at 09:00 UTC)
    tokio::spawn(async move {
        crate::scheduler::run_daily_scheduler(pool, 9, 0, "Crossword", move |pool, dates| {
            let bin = bin.clone();
            let model = model.clone();
            async move {
                crate::scheduler::generate_crosswords_for_dates(&pool, &dates, &bin, &model, port)
                    .await;
            }
        })
        .await;
    });
}

fn build_cors(cors_origin: &str, app_url: &str) -> CorsLayer {
    let parse_origin = |s: &str| -> Option<axum::http::HeaderValue> {
        let trimmed = s.trim();
        if trimmed.is_empty() {
            return None;
        }
        match trimmed.parse::<axum::http::HeaderValue>() {
            Ok(v) => Some(v),
            Err(e) => {
                tracing::error!("Failed to parse header value '{}': {:?}", s, e);
                None
            }
        }
    };

    let mut allowed_origins = vec![];

    if let Some(val) = parse_origin(cors_origin) {
        allowed_origins.push(val);
    }

    if let Some(val) = parse_origin(app_url)
        && !allowed_origins.contains(&val)
    {
        allowed_origins.push(val);
    }

    // Fallback to a safe default if both fail or are empty
    if allowed_origins.is_empty() {
        allowed_origins.push(axum::http::HeaderValue::from_static(
            "http://localhost:5173",
        ));
    }

    CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([Method::GET, Method::POST, Method::PUT])
        .allow_headers([
            axum::http::header::CONTENT_TYPE,
            axum::http::header::AUTHORIZATION,
        ])
        .allow_credentials(true)
}

fn build_router(state: AppState, env: &str) -> Router {
    let router = Router::new()
        .route("/", get(gmlw::handlers::root))
        .route("/guess", post(gmlw::handlers::post_guess))
        .route("/game-state", get(gmlw::handlers::get_game_state))
        .route("/leaderboard", get(gmlw::handlers::get_leaderboard))
        .route("/results", get(gmlw::handlers::get_results))
        .route("/stats", get(gmlw::handlers::get_stats))
        .route("/auth/login", get(auth::login))
        .route("/auth/callback", get(auth::callback))
        .route(
            "/mini_crossword/game-state",
            get(mini_crossword::handlers::get_mini_crossword_game_state),
        )
        .route(
            "/mini_crossword",
            post(mini_crossword::handlers::post_mini_crossword),
        )
        .route(
            "/mini_crossword/session",
            put(mini_crossword::handlers::save_mini_crossword_progress)
                .post(mini_crossword::handlers::save_mini_crossword_progress),
        )
        .route(
            "/mini_crossword/results",
            get(mini_crossword::handlers::get_mini_results),
        )
        .route(
            "/mini_crossword/leaderboard",
            get(mini_crossword::handlers::get_mini_leaderboard),
        )
        .route(
            "/dev/generate-crossword",
            post(mini_crossword::handlers::dev_generate_crossword),
        );

    let router = if env == "development" {
        router.route("/dev/reset", post(gmlw::handlers::dev_reset_game))
    } else {
        router
    };

    router.with_state(state)
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();
    dotenvy::dotenv().ok();
    if std::env::args().nth(1).as_deref() == Some("dump-clues") {
        if let Err(e) = mini_crossword::dump::run().await {
            eprintln!("dump-clues failed: {e}");
            std::process::exit(1);
        }
        return;
    }

    let server_address = std::env::var("SERVER_ADDRESS")
        .unwrap_or_else(|_| "0.0.0.0:3001".to_string())
        .trim()
        .to_string();

    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL not found in environment")
        .trim()
        .to_string();

    let app_url = std::env::var("APP_URL")
        .unwrap_or_else(|_| "http://localhost:5173".to_string())
        .trim()
        .to_string();

    let pool = Arc::new(connect_pool(&database_url).await);
    let oidc_client = auth::OidcClient::new().await.map(Arc::new);
    let (llama_bin_path, llm_model_path, llama_port) = llama_config();

    spawn_schedulers(
        pool.clone(),
        llama_bin_path.clone(),
        llm_model_path.clone(),
        llama_port,
    );

    let state = AppState {
        pool: pool.clone(),
        oidc_client: oidc_client.clone(),
        http_client: reqwest::Client::new(),
        llama_bin_path,
        llm_model_path,
        llama_port,
    };

    let cors_origin = std::env::var("CORS_ORIGIN").unwrap_or_else(|_| app_url.clone());
    let cors = build_cors(&cors_origin, &app_url);
    let env = std::env::var("ENVIRONMENT").unwrap_or_else(|_| "production".to_string());
    let router = build_router(state.clone(), &env);

    let app = if env == "development" || env == "staging" {
        router
            .layer(middleware::from_fn(auth::dev_auth_middleware))
            .layer(cors)
    } else {
        router
            .layer(middleware::from_fn_with_state(
                state.clone(),
                auth::ensure_user_id_middleware,
            ))
            .layer(cors)
    };

    let listener = TcpListener::bind(&server_address)
        .await
        .expect("failed to bind tcp listener");

    tracing::info!("listening on {}", listener.local_addr().unwrap());

    axum::serve(listener, app)
        .await
        .expect("error serving application");
}
