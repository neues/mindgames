mod leaderboard;
mod results;

pub use leaderboard::get_mini_leaderboard;
pub use results::get_mini_results;

use crate::mini_crossword::db::{
    complete_crossword_session, delete_crossword_words, get_crossword_session, get_crossword_words,
    get_or_create_crossword_puzzle, get_or_create_crossword_session, update_session_grid,
};
use crate::mini_crossword::types::{
    CellState, CrosswordPuzzle, CrosswordSubmitResponse, MiniCrosswordGameStateResponse,
    MiniCrosswordSessionState, SaveCrosswordProgressRequest, SubmitCrosswordRequest,
};
use crate::types::AppState;
use crate::utils::client_date;
use axum::{Json, extract::State, http::StatusCode, response::IntoResponse};
use axum_extra::extract::cookie::CookieJar;
use chrono::NaiveDate;
use uuid::Uuid;

async fn resolve_user_and_puzzle(
    state: &AppState,
    jar: &CookieJar,
) -> Result<(Uuid, CrosswordPuzzle), (StatusCode, &'static str)> {
    let user_id = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
        .ok_or((StatusCode::UNAUTHORIZED, "Unauthorized"))?;

    let date = client_date(Some(jar));

    let puzzle = get_or_create_crossword_puzzle(&state.pool, date)
        .await
        .map_err(|e| {
            tracing::error!("resolve_user_and_puzzle: failed to fetch puzzle: {}", e);
            (StatusCode::INTERNAL_SERVER_ERROR, "Failed to fetch puzzle")
        })?;

    Ok((user_id, puzzle))
}

pub async fn get_mini_crossword_game_state(
    State(state): State<AppState>,
    jar: CookieJar,
) -> impl IntoResponse {
    let (user_id, puzzle) = match resolve_user_and_puzzle(&state, &jar).await {
        Ok(pair) => pair,
        Err((status, msg)) => return (status, msg).into_response(),
    };

    let words = match get_crossword_words(&state.pool, puzzle.id).await {
        Ok(w) => w,
        Err(e) => {
            tracing::error!("Failed to fetch words: {}", e);
            return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to fetch words").into_response();
        }
    };

    let session_state = match get_crossword_session(&state.pool, user_id, puzzle.id).await {
        Ok(Some(s)) => {
            let current_grid: Option<Vec<Vec<String>>> = s
                .current_grid
                .as_ref()
                .and_then(|v| serde_json::from_value(v.clone()).ok());

            let status = if s.completed_at.is_some() {
                "completed"
            } else {
                "in_progress"
            };

            Some(MiniCrosswordSessionState {
                started_at: s.started_at,
                completed_at: s.completed_at,
                time_taken_seconds: s.time_taken_seconds,
                current_grid,
                status: status.to_string(),
            })
        }
        Ok(None) => None,
        Err(e) => {
            tracing::error!("Failed to fetch session: {}", e);
            return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to fetch session").into_response();
        }
    };

    let response = MiniCrosswordGameStateResponse {
        puzzle,
        words,
        session: session_state,
    };

    (StatusCode::OK, Json(response)).into_response()
}

pub async fn dev_generate_crossword(State(state): State<AppState>) -> impl IntoResponse {
    let today = chrono::Local::now().date_naive();

    let puzzle = match get_or_create_crossword_puzzle(&state.pool, today).await {
        Ok(p) => p,
        Err(e) => {
            tracing::error!("dev_generate_crossword: failed to get puzzle: {}", e);
            return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to get puzzle").into_response();
        }
    };

    if let Err(e) = delete_crossword_words(&state.pool, puzzle.id).await {
        tracing::error!(
            "dev_generate_crossword: failed to clear existing words: {}",
            e
        );
        return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to clear words").into_response();
    }
    tracing::info!(
        "dev_generate_crossword: cleared existing words for puzzle {}",
        puzzle.id
    );

    crate::scheduler::generate_daily_crossword(
        &state.pool,
        today,
        &state.llama_bin_path,
        &state.llm_model_path,
        state.llama_port,
    )
    .await;

    tracing::info!("dev_generate_crossword: generation complete");
    (StatusCode::OK, "Crossword generated for today").into_response()
}

pub async fn save_mini_crossword_progress(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<SaveCrosswordProgressRequest>,
) -> impl IntoResponse {
    let (user_id, puzzle) = match resolve_user_and_puzzle(&state, &jar).await {
        Ok(pair) => pair,
        Err((status, msg)) => return (status, msg).into_response(),
    };

    if puzzle.id != payload.puzzle_id {
        return (StatusCode::CONFLICT, "Puzzle has changed").into_response();
    }

    let session = match get_or_create_crossword_session(&state.pool, user_id, puzzle.id).await {
        Ok(s) => s,
        Err(e) => {
            tracing::error!(
                "save_mini_crossword_progress: failed to fetch session: {}",
                e
            );
            return (StatusCode::INTERNAL_SERVER_ERROR, "Failed to fetch session").into_response();
        }
    };

    if session.completed_at.is_some() {
        // Puzzle is already done and saved. Silently accept the auto-save
        // to prevent 409 console errors from frontend race conditions.
        return StatusCode::NO_CONTENT.into_response();
    }

    let grid_json = match serde_json::to_value(&payload.grid) {
        Ok(v) => v,
        Err(e) => {
            tracing::error!(
                "save_mini_crossword_progress: failed to serialize grid: {}",
                e
            );
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                "Failed to serialize grid",
            )
                .into_response();
        }
    };

    match update_session_grid(
        &state.pool,
        session.id,
        &grid_json,
        payload.time_taken_seconds,
    )
    .await
    {
        Ok(_) => StatusCode::NO_CONTENT.into_response(),
        Err(e) => {
            tracing::error!("save_mini_crossword_progress: failed to update grid: {}", e);
            (StatusCode::INTERNAL_SERVER_ERROR, "Failed to save progress").into_response()
        }
    }
}

/// Compares a submitted grid against the solution grid.
/// Returns the cell states and whether all non-gap cells are correct.
fn validate_grid(
    payload_grid: &[Vec<String>],
    solution_grid: &[Vec<Option<char>>],
) -> (Vec<Vec<CellState>>, bool) {
    let mut cells = Vec::with_capacity(5);
    let mut all_correct = true;

    for (row_idx, row) in payload_grid.iter().enumerate() {
        let mut cell_row = Vec::with_capacity(5);
        for (col_idx, cell) in row.iter().enumerate() {
            if let Some(expected_char) = solution_grid[row_idx][col_idx] {
                let submitted_char = cell.chars().next().unwrap_or(' ').to_ascii_uppercase();
                let is_correct = submitted_char == expected_char;

                if !is_correct {
                    all_correct = false;
                }

                cell_row.push(if is_correct {
                    CellState::Correct
                } else {
                    CellState::Incorrect
                });
            } else {
                cell_row.push(CellState::Correct);
            }
        }
        cells.push(cell_row);
    }

    (cells, all_correct)
}

pub async fn post_mini_crossword(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<SubmitCrosswordRequest>,
) -> Result<Json<CrosswordSubmitResponse>, StatusCode> {
    let user_id = jar
        .get("user_id")
        .and_then(|c| Uuid::parse_str(c.value()).ok())
        .ok_or(StatusCode::UNAUTHORIZED)?;

    let client_date = client_date(Some(&jar));
    let game_date = payload
        .game_date
        .as_deref()
        .and_then(|s| NaiveDate::parse_from_str(s, "%Y-%m-%d").ok())
        .unwrap_or(client_date);

    if game_date != client_date {
        return Ok(Json(CrosswordSubmitResponse {
            cells: vec![vec![CellState::Incorrect; 5]; 5], // TODO: dynamic
            game_over: true,
            all_correct: false,
            puzzle_expired: true,
        }));
    }

    let puzzle = get_or_create_crossword_puzzle(&state.pool, client_date)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let db_words = get_crossword_words(&state.pool, puzzle.id)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Derive grid dimensions from the words
    let mut max_row = 0usize;
    let mut max_col = 0usize;
    for word in &db_words {
        let start_row =
            usize::try_from(word.start_row).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        let start_col =
            usize::try_from(word.start_col).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        let len = word.word.chars().count();
        let (end_row, end_col) = match word.direction.as_str() {
            "across" => (start_row, start_col + len),
            "down" => (start_row + len, start_col),
            _ => continue,
        };
        max_row = max_row.max(end_row);
        max_col = max_col.max(end_col);
    }

    let rows = max_row;
    let cols = max_col;

    // Validate payload dimensions match puzzle
    if payload.grid.len() != rows || payload.grid.iter().any(|row| row.len() != cols) {
        return Err(StatusCode::BAD_REQUEST);
    }

    // Build solution grid using Option<char> so we can identify gaps (None)
    let mut solution_grid = vec![vec![None; cols]; rows];
    for word in &db_words {
        let start_row =
            usize::try_from(word.start_row).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        let start_col =
            usize::try_from(word.start_col).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

        for (i, ch) in word.word.chars().enumerate() {
            let (row, col) = match word.direction.as_str() {
                "across" => (start_row, start_col + i),
                "down" => (start_row + i, start_col),
                _ => continue,
            };
            let cell = solution_grid
                .get_mut(row)
                .and_then(|r| r.get_mut(col))
                .ok_or(StatusCode::INTERNAL_SERVER_ERROR)?;
            *cell = Some(ch.to_ascii_uppercase());
        }
    }

    // Check if all NON-GAP cells are filled
    for (sol_row, pay_row) in solution_grid.iter().zip(payload.grid.iter()) {
        for (sol_cell, pay_cell) in sol_row.iter().zip(pay_row.iter()) {
            if sol_cell.is_some() && pay_cell.trim().is_empty() {
                return Err(StatusCode::BAD_REQUEST);
            }
        }
    }

    let (cells, all_correct) = validate_grid(&payload.grid, &solution_grid);

    let session = get_or_create_crossword_session(&state.pool, user_id, puzzle.id)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let grid_json =
        serde_json::to_value(&payload.grid).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Only update grid/time if not already completed
    if session.completed_at.is_none() {
        update_session_grid(
            &state.pool,
            session.id,
            &grid_json,
            payload.time_taken_seconds,
        )
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    }

    if all_correct && session.completed_at.is_none() {
        complete_crossword_session(&state.pool, session.id)
            .await
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    }

    Ok(Json(CrosswordSubmitResponse {
        cells,
        game_over: all_correct,
        all_correct,
        puzzle_expired: false,
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Builds a submitted grid from row patterns; '.' is an empty cell.
    fn payload(rows: [&str; 5]) -> Vec<Vec<String>> {
        rows.iter()
            .map(|row| {
                row.chars()
                    .map(|c| {
                        if c == '.' {
                            String::new()
                        } else {
                            c.to_string()
                        }
                    })
                    .collect()
            })
            .collect()
    }

    /// Builds a solution grid from row patterns; '.' is a gap.
    fn solution(rows: [&str; 5]) -> Vec<Vec<Option<char>>> {
        rows.iter()
            .map(|row| {
                row.chars()
                    .map(|c| if c == '.' { None } else { Some(c) })
                    .collect()
            })
            .collect()
    }

    const EMPTY: [&str; 5] = ["ACTS.", ".....", ".....", ".....", "....."];

    #[test]
    fn test_validate_grid_all_correct() {
        let solution_grid = solution(EMPTY);
        let payload_grid = payload(EMPTY);

        let (cells, all_correct) = validate_grid(&payload_grid, &solution_grid);

        assert!(all_correct);
        assert_eq!(cells[0][0], CellState::Correct);
        assert_eq!(cells[0][1], CellState::Correct);
        assert_eq!(cells[0][2], CellState::Correct);
        assert_eq!(cells[0][3], CellState::Correct);
        // Gap cell should be marked correct
        assert_eq!(cells[0][4], CellState::Correct);
    }

    #[test]
    fn test_validate_grid_one_incorrect() {
        let solution_grid = solution(EMPTY);
        let payload_grid = payload(["AXTS.", ".....", ".....", ".....", "....."]);

        let (cells, all_correct) = validate_grid(&payload_grid, &solution_grid);

        assert!(!all_correct);
        assert_eq!(cells[0][0], CellState::Correct);
        assert_eq!(cells[0][1], CellState::Incorrect);
        assert_eq!(cells[0][2], CellState::Correct);
        assert_eq!(cells[0][3], CellState::Correct);
    }

    #[test]
    fn test_validate_grid_all_incorrect() {
        let solution_grid = solution(EMPTY);
        let payload_grid = payload(["ZZZZ.", ".....", ".....", ".....", "....."]);

        let (cells, all_correct) = validate_grid(&payload_grid, &solution_grid);

        assert!(!all_correct);
        assert_eq!(cells[0][0], CellState::Incorrect);
        assert_eq!(cells[0][1], CellState::Incorrect);
        assert_eq!(cells[0][2], CellState::Incorrect);
        assert_eq!(cells[0][3], CellState::Incorrect);
        // Gap cell still correct
        assert_eq!(cells[0][4], CellState::Correct);
    }

    #[test]
    fn test_validate_grid_case_insensitive() {
        let solution_grid = solution(EMPTY);
        let payload_grid = payload(["acts.", ".....", ".....", ".....", "....."]);

        let (_, all_correct) = validate_grid(&payload_grid, &solution_grid);

        assert!(all_correct);
    }

    #[test]
    fn test_validate_grid_gaps_always_correct() {
        let solution_grid = solution(["A.T.S", ".....", ".....", ".....", "....."]);
        let payload_grid = payload(["AXTXS", ".....", ".....", ".....", "....."]);

        let (cells, all_correct) = validate_grid(&payload_grid, &solution_grid);

        // Even though user typed "X" in gap cells, they should be marked correct
        assert!(all_correct);
        assert_eq!(cells[0][1], CellState::Correct);
        assert_eq!(cells[0][3], CellState::Correct);
    }
}
