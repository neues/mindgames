mod leaderboard;
mod results;

use crate::gmlw::db::{
    delete_game_session, get_or_create_daily_word, get_or_create_game_session, get_session_guesses,
};
use crate::gmlw::game::{MAX_TRIES, WORD_LENGTH, evaluate_guess, is_valid_guess, sanitize_word};
use crate::gmlw::types::{
    EvaluatedGuess, GameStateResponse, GuessRequest, GuessResponse, GuessStatus, LetterEvaluation,
    LetterResult,
};
use crate::types::AppState;
use crate::utils::client_date;
use axum::{Json, extract::State, http::StatusCode};
use axum_extra::extract::cookie::CookieJar;
use chrono::{Local, NaiveDate};
pub use leaderboard::get_leaderboard;
pub use results::{get_results, get_stats};
use sqlx::PgPool;
use uuid::Uuid;

fn extract_user_id(jar: &CookieJar, fallback: Option<Uuid>) -> Option<Uuid> {
    jar.get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
        .or(fallback)
}

/// Builds a response carrying no evaluated guess, for rejected or terminated attempts.
fn empty_guess_response(
    user_id: Uuid,
    status: &str,
    attempts_remaining: i32,
    game_over: bool,
    guess_status: GuessStatus,
    correct_answer: Option<String>,
) -> GuessResponse {
    GuessResponse {
        user_id,
        status: status.to_string(),
        evaluated_guess: EvaluatedGuess {
            value: String::new(),
            evaluation: vec![],
        },
        attempts_remaining,
        game_over,
        guess_status,
        correct_answer,
    }
}

pub async fn root(State(_): State<AppState>) -> &'static str {
    "GMLW API"
}

#[axum::debug_handler]
pub async fn get_game_state(
    State(state): State<AppState>,
    jar: CookieJar,
) -> Result<Json<GameStateResponse>, StatusCode> {
    let pool = &state.pool;
    let user_id = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
        .ok_or(StatusCode::UNAUTHORIZED)?;

    let today = client_date(Some(&jar));
    let daily_word = get_or_create_daily_word(pool, today).await.map_err(|e| {
        tracing::error!("get_game_state: failed to get daily word: {:?}", e);
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    let session = sqlx::query_file_as!(
        crate::gmlw::types::GameSession,
        "queries/gmlw/get_game_session.sql",
        user_id,
        daily_word.id
    )
    .fetch_optional(pool.as_ref())
    .await
    .map_err(|e| {
        tracing::error!("get_game_state: db error fetching session: {:?}", e);
        StatusCode::INTERNAL_SERVER_ERROR
    })?
    .ok_or(StatusCode::NO_CONTENT)?;

    let guesses = sqlx::query_file!("queries/gmlw/get_guesses.sql", session.id)
        .fetch_all(pool.as_ref())
        .await
        .map_err(|e| {
            tracing::error!("get_game_state: db error fetching guesses: {:?}", e);
            StatusCode::INTERNAL_SERVER_ERROR
        })?
        .into_iter()
        .map(|g| {
            let evaluation: Vec<LetterEvaluation> =
                serde_json::from_value(g.evaluation_result).unwrap_or_default();
            EvaluatedGuess {
                value: g.word_guessed,
                evaluation,
            }
        })
        .collect();

    Ok(Json(GameStateResponse {
        user_id: session.user_id,
        status: session.game_status.clone(),
        guesses,
        attempts_remaining: MAX_TRIES - session.attempts_used,
        game_over: session.game_status != "in_progress",
        correct_answer: if session.game_status == "lost" {
            Some(daily_word.word.clone())
        } else {
            None
        },
        puzzle_date: daily_word.date,
    }))
}

/// Returns the rejection status for a guess, or None when it is playable.
fn rejection_reason(guess: &str, existing_guesses: &[String]) -> Option<GuessStatus> {
    if existing_guesses.iter().any(|g| g == guess) {
        return Some(GuessStatus::AlreadyGuessed);
    }
    if guess.len() != WORD_LENGTH {
        return Some(GuessStatus::InvalidLength);
    }
    if !is_valid_guess(guess) {
        return Some(GuessStatus::NotInDictionary);
    }
    None
}

async fn expired_puzzle_response(
    pool: &PgPool,
    user_id: Uuid,
    game_date: NaiveDate,
) -> Result<Json<GuessResponse>, StatusCode> {
    let expired_word = get_or_create_daily_word(pool, game_date)
        .await
        .map_err(|e| {
            tracing::error!("post_guess: failed to get expired daily word: {:?}", e);
            StatusCode::INTERNAL_SERVER_ERROR
        })?;

    Ok(Json(empty_guess_response(
        user_id,
        "lost",
        0,
        true,
        GuessStatus::PuzzleExpired,
        Some(expired_word.word),
    )))
}

async fn record_guess(
    pool: &PgPool,
    session_id: i32,
    attempts_used: i32,
    guess: &str,
    evaluation: &[LetterEvaluation],
    new_status: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query_file!(
        "queries/gmlw/insert_guess.sql",
        session_id,
        attempts_used,
        guess,
        sqlx::types::Json(evaluation) as _
    )
    .execute(pool)
    .await
    .map_err(|e| {
        tracing::error!("record_guess: failed to insert guess: {:?}", e);
        e
    })?;

    sqlx::query_file!(
        "queries/gmlw/update_game_session.sql",
        new_status,
        session_id
    )
    .execute(pool)
    .await
    .map_err(|e| {
        tracing::error!("record_guess: failed to update session: {:?}", e);
        e
    })?;

    Ok(())
}

pub async fn post_guess(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<GuessRequest>,
) -> Result<Json<GuessResponse>, StatusCode> {
    let pool = &state.pool;
    let user_id = extract_user_id(&jar, payload.user_id).ok_or(StatusCode::UNAUTHORIZED)?;

    let guess = sanitize_word(&payload.guess);
    tracing::debug!("post_guess: sanitized guess={}", guess);

    let today = client_date(Some(&jar));
    let game_date = payload
        .game_date
        .as_deref()
        .and_then(|s| NaiveDate::parse_from_str(s, "%Y-%m-%d").ok())
        .unwrap_or(today);

    if game_date != today {
        return expired_puzzle_response(pool, user_id, game_date).await;
    }

    let daily_word = get_or_create_daily_word(pool, today).await.map_err(|e| {
        tracing::error!("post_guess: failed to get daily word: {:?}", e);
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    let mut session = get_or_create_game_session(pool, user_id, daily_word.id)
        .await
        .map_err(|e| {
            tracing::error!("post_guess: failed to get/create session: {:?}", e);
            StatusCode::INTERNAL_SERVER_ERROR
        })?;

    let remaining = MAX_TRIES - session.attempts_used;

    // Check if game is already over
    if session.game_status != "in_progress" {
        return Ok(Json(empty_guess_response(
            session.user_id,
            &session.game_status,
            remaining,
            true,
            GuessStatus::GameAlreadyOver,
            None,
        )));
    }

    let existing_guesses = get_session_guesses(pool, session.id).await.map_err(|e| {
        tracing::error!("post_guess: failed to get session guesses: {:?}", e);
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    if let Some(reason) = rejection_reason(&guess, &existing_guesses) {
        return Ok(Json(empty_guess_response(
            session.user_id,
            &session.game_status,
            remaining,
            false,
            reason,
            None,
        )));
    }

    let evaluation = evaluate_guess(&guess, &daily_word.word);
    session.attempts_used += 1;

    let is_correct = evaluation
        .iter()
        .all(|e| matches!(e.result, LetterResult::Correct));

    let new_status = if is_correct {
        "won"
    } else if session.attempts_used >= MAX_TRIES {
        "lost"
    } else {
        "in_progress"
    };

    record_guess(
        pool,
        session.id,
        session.attempts_used,
        &guess,
        &evaluation,
        new_status,
    )
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(GuessResponse {
        user_id: session.user_id,
        status: new_status.to_string(),
        evaluated_guess: EvaluatedGuess {
            value: guess,
            evaluation,
        },
        attempts_remaining: MAX_TRIES - session.attempts_used,
        game_over: new_status != "in_progress",
        guess_status: GuessStatus::Accepted,
        correct_answer: if new_status == "lost" {
            Some(daily_word.word.clone())
        } else {
            None
        },
    }))
}

pub async fn dev_reset_game(
    State(state): State<AppState>,
    jar: CookieJar,
) -> Result<StatusCode, StatusCode> {
    let pool = &state.pool;
    let user_id = extract_user_id(&jar, None).ok_or(StatusCode::UNAUTHORIZED)?;

    let today = Local::now().date_naive();
    let daily_word = get_or_create_daily_word(pool, today).await.map_err(|e| {
        tracing::error!("dev_reset_game: failed to get daily word: {:?}", e);
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    delete_game_session(pool, user_id, daily_word.id)
        .await
        .map_err(|e| {
            tracing::error!("dev_reset_game: failed to delete session: {:?}", e);
            StatusCode::INTERNAL_SERVER_ERROR
        })?;

    Ok(StatusCode::NO_CONTENT)
}
