use crate::mini_crossword::db::{MiniDayResultRow, get_mini_day_results};
use crate::mini_crossword::types::{MiniDayResults, MiniPlayerResult, MiniResultsResponse};
use crate::types::AppState;
use crate::utils::client_date;
use axum::{Json, extract::State, http::StatusCode, response::IntoResponse};
use axum_extra::extract::cookie::CookieJar;
use uuid::Uuid;

pub async fn get_mini_results(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let user_id = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok());

    let today = client_date(Some(&jar));
    let yesterday = today - chrono::Duration::days(1);

    let fallback_uuid = Uuid::nil();
    let query_user_id = user_id.unwrap_or(fallback_uuid);

    let today_results = get_mini_day_results(&state.pool, today, query_user_id)
        .await
        .unwrap_or_default();
    let yesterday_results = get_mini_day_results(&state.pool, yesterday, query_user_id)
        .await
        .unwrap_or_default();

    let map_results = |rows: Vec<MiniDayResultRow>| {
        let results: Vec<MiniPlayerResult> = rows
            .into_iter()
            .map(|r| MiniPlayerResult {
                display_name: r.display_name.unwrap_or_else(|| "Unknown".to_string()),
                time_taken_seconds: r.time_taken_seconds.unwrap_or(0),
            })
            .collect();
        let completed_players: Vec<String> =
            results.iter().map(|r| r.display_name.clone()).collect();
        (results, completed_players)
    };

    let (today_res, today_completed) = map_results(today_results);
    let (yesterday_res, yesterday_completed) = map_results(yesterday_results);

    let response = MiniResultsResponse {
        today: MiniDayResults {
            date: today.format("%Y-%m-%d").to_string(),
            results: today_res,
            completed_players: today_completed,
        },
        yesterday: MiniDayResults {
            date: yesterday.format("%Y-%m-%d").to_string(),
            results: yesterday_res,
            completed_players: yesterday_completed,
        },
    };

    (StatusCode::OK, Json(response))
}
