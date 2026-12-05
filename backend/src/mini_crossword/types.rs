use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct MiniCrosswordSession {
    pub id: Uuid,
    #[allow(dead_code)] // Required for DB schema, leaderboards, and user isolation
    pub user_id: Uuid,
    #[allow(dead_code)] // Required to link the session to the specific puzzle
    pub puzzle_id: i32,
    pub started_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
    pub time_taken_seconds: Option<i32>,
    pub current_grid: Option<serde_json::Value>,
}

#[derive(Serialize)]
pub struct MiniCrosswordSessionState {
    pub started_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
    pub time_taken_seconds: Option<i32>,
    pub current_grid: Option<Vec<Vec<String>>>,
    pub status: String,
}

#[derive(Serialize)]
pub struct MiniCrosswordGameStateResponse {
    pub puzzle: CrosswordPuzzle,
    pub words: Vec<CrosswordWord>,
    pub session: Option<MiniCrosswordSessionState>,
}

pub struct NewCrosswordWord<'a> {
    pub puzzle_id: i32,
    pub word: &'a str,
    pub definition: &'a str,
    pub hint: Option<&'a str>,
    pub start_row: i32,
    pub start_col: i32,
    pub direction: &'a str,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum Cell {
    Letter(char),
    Gap,
}

#[derive(Debug, Clone)]
pub struct PlacedWord {
    pub word: String,
    pub definition: String,
    pub start_row: usize,
    pub start_col: usize,
    pub direction: Direction,
}

#[derive(Debug, Clone, PartialEq)]
pub enum Direction {
    Across,
    Down,
}

impl Direction {
    pub fn as_str(&self) -> &'static str {
        match self {
            Direction::Across => "across",
            Direction::Down => "down",
        }
    }
}

#[derive(Debug, Clone)]
pub struct CrosswordGrid {
    pub cells: Vec<Vec<Cell>>,
    pub placed_words: Vec<PlacedWord>,
}

impl CrosswordGrid {
    pub fn new(rows: usize, cols: usize) -> Self {
        Self {
            cells: vec![vec![Cell::Gap; cols]; rows],
            placed_words: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CrosswordPuzzle {
    pub id: i32,
    pub date: chrono::NaiveDate,
    pub day_number: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CrosswordWord {
    pub id: i32,
    pub puzzle_id: i32,
    #[serde(skip)]
    pub word: String,
    pub hint: Option<String>,
    pub start_row: i32,
    pub start_col: i32,
    pub direction: String,
    pub length: Option<i32>,
}

#[derive(Deserialize)]
pub struct SaveCrosswordProgressRequest {
    pub grid: Vec<Vec<String>>,
    pub time_taken_seconds: Option<i32>,
    pub puzzle_id: i32,
}

#[derive(Deserialize)]
pub struct SubmitCrosswordRequest {
    pub grid: Vec<Vec<String>>,
    pub game_date: Option<String>,
    pub time_taken_seconds: Option<i32>,
}

#[derive(Serialize)]
pub struct CrosswordSubmitResponse {
    pub cells: Vec<Vec<CellState>>,
    pub game_over: bool,
    pub all_correct: bool,
    pub puzzle_expired: bool,
}

#[derive(Debug, PartialEq, Serialize, Clone, Copy)]
#[serde(rename_all = "UPPERCASE")]
pub enum CellState {
    Correct,
    Incorrect,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MiniPlayerResult {
    pub display_name: String,
    pub time_taken_seconds: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MiniDayResults {
    pub date: String,
    pub results: Vec<MiniPlayerResult>,
    pub completed_players: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MiniResultsResponse {
    pub today: MiniDayResults,
    pub yesterday: MiniDayResults,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MiniDailyTime {
    pub date: String,
    pub time: Option<i32>,
    pub status: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MiniWeeklyPlayerTime {
    pub display_name: String,
    pub daily_times: Vec<MiniDailyTime>,
    pub average_time: Option<f64>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MiniLeaderboardResponse {
    pub week_start: String,
    pub week_end: String,
    pub current_week: Vec<MiniWeeklyPlayerTime>,
    pub previous_week: Vec<MiniWeeklyPlayerTime>,
}

#[derive(Debug, sqlx::FromRow)]
pub struct MiniIncompleteSessionRow {
    pub user_id: Uuid,
    pub date: NaiveDate,
    pub display_name: Option<String>,
}
