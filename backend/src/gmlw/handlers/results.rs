use crate::gmlw::db::{get_results_two_days, get_user_stats};
use crate::gmlw::types::ResultsResponse;
use crate::types::AppState;
use crate::utils::client_date;
use axum::extract::Query;
use axum::response::IntoResponse;
use axum::{Json, extract::State, http::StatusCode};
use axum_extra::extract::cookie::CookieJar;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct ResultsParams {
    pub limit: Option<i64>,
}

pub async fn get_results(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(params): Query<ResultsParams>,
) -> Result<Json<ResultsResponse>, StatusCode> {
    let pool = &state.pool;
    let user_id = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
        .ok_or(StatusCode::UNAUTHORIZED)?;

    let today = client_date(Some(&jar));
    let limit = params.limit.unwrap_or(i64::MAX);

    let results = get_results_two_days(pool, user_id, today, limit)
        .await
        .map_err(|e| {
            tracing::error!("get_results: db error: {:?}", e);
            StatusCode::INTERNAL_SERVER_ERROR
        })?;

    Ok(Json(results))
}

pub async fn get_stats(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let pool = &state.pool;
    let Some(user_id) = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
    else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({"error": "unauthorized"})),
        )
            .into_response();
    };

    match get_user_stats(pool.as_ref(), user_id).await {
        Ok(user_stats) => Json(user_stats).into_response(),
        Err(e) => {
            tracing::error!("get_stats: db error: {:?}", e);
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "internal error"})),
            )
                .into_response()
        }
    }
}
