use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, FromRow, Serialize)]
pub struct DailyWord {
    pub id: i32,
    pub day_number: i32,
    pub word: String,
    pub date: NaiveDate,
}

#[derive(Debug, FromRow)]
pub struct GameSession {
    pub id: i32,
    pub user_id: Uuid,
    pub game_status: String,
    pub attempts_used: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LetterEvaluation {
    pub letter: char,
    pub result: LetterResult,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum LetterResult {
    Correct,
    Present,
    Absent,
}

#[derive(Debug, Deserialize)]
pub struct GuessRequest {
    pub user_id: Option<Uuid>,
    pub guess: String,
    pub game_date: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct EvaluatedGuess {
    pub value: String,
    pub evaluation: Vec<LetterEvaluation>,
}

#[derive(Debug, Serialize)]
pub struct GuessResponse {
    pub user_id: Uuid,
    pub status: String,
    pub evaluated_guess: EvaluatedGuess,
    pub attempts_remaining: i32,
    pub game_over: bool,
    pub guess_status: GuessStatus,
    pub correct_answer: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct GameStateResponse {
    pub user_id: Uuid,
    pub status: String,
    pub guesses: Vec<EvaluatedGuess>,
    pub attempts_remaining: i32,
    pub game_over: bool,
    pub correct_answer: Option<String>,
    pub puzzle_date: NaiveDate,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum GuessStatus {
    Accepted,
    InvalidLength,
    NotInDictionary,
    AlreadyGuessed,
    GameAlreadyOver,
    PuzzleExpired,
}

// Results endpoint types
#[derive(Debug, Serialize, Clone)]
pub struct PlayerResult {
    pub display_name: String,
    pub game_status: String,
    pub attempts_used: i32,
    pub evaluations: Vec<Vec<LetterResult>>,
}

#[derive(serde::Serialize)]
pub struct DayResults {
    pub date: chrono::NaiveDate,
    pub results: Vec<PlayerResult>,
    pub completed_players: Vec<String>,
    pub in_progress_players: Vec<String>,
}

#[derive(serde::Serialize)]
pub struct ResultsResponse {
    pub user_completed: bool,
    pub today: DayResults,
    pub yesterday: DayResults,
}

#[derive(serde::Serialize)]
pub struct StatsResponse {
    pub streak: i32,
    pub success_rate: f64,
    pub games_played: i32,
    pub games_solved: i32,
    pub average_attempts: f64,
    pub guess_distribution: std::collections::HashMap<i32, i32>,
}

#[derive(serde::Serialize)]
pub struct DailyScore {
    pub date: chrono::NaiveDate,
    pub score: i32,
    pub status: String,
}

#[derive(serde::Serialize)]
pub struct WeeklyPlayerScore {
    pub display_name: String,
    pub daily_scores: Vec<DailyScore>,
    pub current_avg: Option<f64>,
    pub total_guesses: i32,
    pub qualified: bool,
}
#[derive(serde::Serialize)]
pub struct PreviousWeekPlayerScore {
    pub display_name: String,
    pub total_guesses: i32,
    pub avg: f64,
    pub qualified: bool,
}

#[derive(serde::Serialize)]
pub struct LeaderboardResponse {
    pub week_start: chrono::NaiveDate,
    pub week_end: chrono::NaiveDate,
    pub current_week: Vec<WeeklyPlayerScore>,
    pub previous_week: Vec<PreviousWeekPlayerScore>,
}
