use crate::gmlw::db::fetch_leaderboard;
use crate::gmlw::types::LeaderboardResponse;
use crate::types::AppState;
use crate::utils::client_date;
use axum::{Json, extract::State, http::StatusCode};
use axum_extra::extract::cookie::CookieJar;
use uuid::Uuid;

pub async fn get_leaderboard(
    State(state): State<AppState>,
    jar: CookieJar,
) -> Result<Json<LeaderboardResponse>, StatusCode> {
    let pool = &state.pool;
    let user_id = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
        .ok_or(StatusCode::UNAUTHORIZED)?;

    let today = client_date(Some(&jar));

    let leaderboard = fetch_leaderboard(pool.as_ref(), today, user_id)
        .await
        .map_err(|e| {
            tracing::error!("get_leaderboard: db error: {:?}", e);
            StatusCode::INTERNAL_SERVER_ERROR
        })?;

    Ok(Json(leaderboard))
}
