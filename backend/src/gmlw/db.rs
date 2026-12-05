use chrono::NaiveDate;
use rand::seq::IndexedRandom;
use sqlx::PgPool;
use uuid::Uuid;

use crate::gmlw::game::words_list;
use crate::gmlw::types::{
    DailyScore, DailyWord, DayResults, GameSession, LeaderboardResponse, LetterResult,
    PlayerResult, PreviousWeekPlayerScore, ResultsResponse, StatsResponse, WeeklyPlayerScore,
};

type PlayerScoreMap =
    std::collections::BTreeMap<(Uuid, String), Vec<(chrono::NaiveDate, i32, String)>>;

const MISS_SCORE: i32 = 7;
const DAYS_PER_WEEK: i32 = 7;
const QUALIFYING_AVG: f64 = 6.0;

fn outcome(game_status: &str) -> String {
    if game_status == "won" {
        "won".to_string()
    } else {
        "lost".to_string()
    }
}

fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

pub async fn get_or_create_daily_word(
    pool: &PgPool,
    target_date: NaiveDate,
) -> Result<DailyWord, sqlx::Error> {
    if let Some(daily_word) =
        sqlx::query_file_as!(DailyWord, "queries/gmlw/get_daily_word.sql", target_date)
            .fetch_optional(pool)
            .await?
    {
        return Ok(daily_word);
    }

    let dictionary = words_list();

    let last_day_number: Option<i32> =
        sqlx::query_file_scalar!("queries/gmlw/get_max_day_number.sql")
            .fetch_optional(pool)
            .await?
            .flatten();

    let next_day_number = last_day_number.map_or(1, |n| n + 1);

    let word = {
        let mut rng = rand::rng();
        dictionary.choose(&mut rng).unwrap().clone()
    };

    let daily_word = sqlx::query_file_as!(
        DailyWord,
        "queries/gmlw/insert_daily_word.sql",
        next_day_number,
        word,
        target_date
    )
    .fetch_one(pool)
    .await?;

    Ok(daily_word)
}

pub async fn get_or_create_game_session(
    pool: &PgPool,
    user_id: Uuid,
    daily_word_id: i32,
) -> Result<GameSession, sqlx::Error> {
    if let Some(session) = sqlx::query_file_as!(
        GameSession,
        "queries/gmlw/get_game_session.sql",
        user_id,
        daily_word_id
    )
    .fetch_optional(pool)
    .await?
    {
        return Ok(session);
    }

    let session = sqlx::query_file_as!(
        GameSession,
        "queries/gmlw/insert_game_session.sql",
        user_id,
        daily_word_id
    )
    .fetch_one(pool)
    .await?;

    Ok(session)
}

pub async fn get_session_guesses(
    pool: &PgPool,
    session_id: i32,
) -> Result<Vec<String>, sqlx::Error> {
    sqlx::query_file_scalar!("queries/gmlw/get_session_guesses.sql", session_id)
        .fetch_all(pool)
        .await
}

pub async fn delete_game_session(
    pool: &PgPool,
    user_id: Uuid,
    daily_word_id: i32,
) -> Result<(), sqlx::Error> {
    sqlx::query_file!(
        "queries/gmlw/delete_game_session.sql",
        user_id,
        daily_word_id
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn get_day_results(
    pool: &PgPool,
    requesting_user_id: Uuid,
    date: chrono::NaiveDate,
    limit: i64,
) -> Result<DayResults, sqlx::Error> {
    let completed_players: Vec<String> =
        sqlx::query_file_scalar!("queries/gmlw/get_completed_players.sql", date, limit)
            .fetch_all(pool)
            .await?
            .into_iter()
            .flatten()
            .collect();

    let in_progress_players: Vec<String> =
        sqlx::query_file_scalar!("queries/gmlw/get_in_progress_players.sql", date)
            .fetch_all(pool)
            .await?
            .into_iter()
            .flatten()
            .collect();

    let rows = sqlx::query_file!(
        "queries/gmlw/get_day_results.sql",
        requesting_user_id,
        date,
        limit
    )
    .fetch_all(pool)
    .await?;

    let results = rows
        .into_iter()
        .map(|row| {
            let evaluations_json: serde_json::Value =
                row.evaluations.unwrap_or(serde_json::Value::Array(vec![]));
            let evaluations = evaluations_json
                .as_array()
                .unwrap_or(&vec![])
                .iter()
                .map(|guess_array| {
                    guess_array
                        .as_array()
                        .unwrap_or(&vec![])
                        .iter()
                        .map(|result_str| match result_str.as_str().unwrap_or("absent") {
                            "correct" => LetterResult::Correct,
                            "present" => LetterResult::Present,
                            _ => LetterResult::Absent,
                        })
                        .collect()
                })
                .collect();

            PlayerResult {
                display_name: row.display_name.unwrap_or_else(|| "Unknown".to_string()),
                game_status: row.game_status,
                attempts_used: row.attempts_used,
                evaluations,
            }
        })
        .collect();

    Ok(DayResults {
        date,
        results,
        completed_players,
        in_progress_players,
    })
}

pub async fn get_results_two_days(
    pool: &PgPool,
    requesting_user_id: Uuid,
    today: chrono::NaiveDate,
    limit: i64,
) -> Result<ResultsResponse, sqlx::Error> {
    let yesterday = today - chrono::Duration::days(1);

    let user_completed: bool = sqlx::query_file_scalar!(
        "queries/gmlw/get_user_completed.sql",
        requesting_user_id,
        today
    )
    .fetch_one(pool)
    .await?
    .unwrap_or(false);

    let today_results = if user_completed {
        get_day_results(pool, requesting_user_id, today, limit).await?
    } else {
        let completed_players: Vec<String> =
            sqlx::query_file_scalar!("queries/gmlw/get_completed_players.sql", today, limit)
                .fetch_all(pool)
                .await?
                .into_iter()
                .flatten()
                .collect();

        let in_progress_players: Vec<String> =
            sqlx::query_file_scalar!("queries/gmlw/get_in_progress_players.sql", today)
                .fetch_all(pool)
                .await?
                .into_iter()
                .flatten()
                .collect();

        DayResults {
            date: today,
            results: vec![],
            completed_players,
            in_progress_players,
        }
    };

    let yesterday_results = get_day_results(pool, requesting_user_id, yesterday, limit).await?;

    Ok(ResultsResponse {
        user_completed,
        today: today_results,
        yesterday: yesterday_results,
    })
}

pub async fn get_user_stats(
    pool: &sqlx::PgPool,
    user_id: uuid::Uuid,
) -> Result<StatsResponse, sqlx::Error> {
    let rows = sqlx::query_file!("queries/gmlw/get_user_stats.sql", user_id)
        .fetch_all(pool)
        .await?;

    let today = chrono::Local::now().date_naive();

    let mut streak = 0i32;
    let mut expected = today;
    for row in &rows {
        if row.date == expected && row.game_status == "won" {
            streak += 1;
            expected = expected.pred_opt().unwrap_or(expected);
        } else {
            break;
        }
    }

    let mut games_played: i32 = 0;
    let mut games_solved: i32 = 0;
    let mut attempts_total: i32 = 0;
    let mut attempts_count: i32 = 0;

    for row in &rows {
        games_played += 1;
        if row.game_status == "won" {
            games_solved += 1;
        }
        if row.game_status == "won" || row.game_status == "lost" {
            attempts_total += row.attempts_used;
            attempts_count += 1;
        }
    }

    let average_attempts = if attempts_count > 0 {
        f64::from(attempts_total) / f64::from(attempts_count)
    } else {
        0.0
    };

    let success_rate = if games_played > 0 {
        (f64::from(games_solved) / f64::from(games_played)) * 100.0
    } else {
        0.0
    };

    let mut guess_distribution: std::collections::HashMap<i32, i32> =
        (1..=6).map(|n| (n, 0)).collect();
    for row in rows.iter().filter(|r| r.game_status == "won") {
        *guess_distribution.entry(row.attempts_used).or_insert(0) += 1;
    }

    Ok(StatsResponse {
        streak,
        success_rate,
        games_played,
        games_solved,
        average_attempts,
        guess_distribution,
    })
}

fn build_current_week(
    player_map: PlayerScoreMap,
    days_so_far: &[NaiveDate],
    incomplete_days: &[(String, NaiveDate)],
    today: NaiveDate,
    user_completed: bool,
    requesting_user_id: Uuid,
) -> Vec<WeeklyPlayerScore> {
    let mut current_week: Vec<WeeklyPlayerScore> = player_map
        .into_iter()
        .filter_map(|((player_id, display_name), scores)| {
            let is_requesting_user = player_id == requesting_user_id;

            let daily_scores: Vec<DailyScore> = days_so_far
                .iter()
                .filter_map(|&date| {
                    let completed = scores.iter().find(|(d, _, _)| *d == date);
                    match completed {
                        Some((_, score, status)) => Some(DailyScore {
                            date,
                            score: *score,
                            status: if !user_completed && !is_requesting_user && date == today {
                                "hidden".to_string()
                            } else {
                                status.clone()
                            },
                        }),
                        None if date < today => {
                            let is_incomplete = incomplete_days
                                .iter()
                                .any(|(name, d)| name == &display_name && *d == date);
                            Some(DailyScore {
                                date,
                                score: MISS_SCORE,
                                status: if is_incomplete {
                                    "incomplete".to_string()
                                } else {
                                    "miss".to_string()
                                },
                            })
                        }
                        None => None,
                    }
                })
                .collect();

            if daily_scores.is_empty() {
                return None;
            }

            let (total_guesses, day_count) =
                daily_scores.iter().fold((0i32, 0i32), |(total, count), d| {
                    (total + d.score, count + 1)
                });

            let current_avg = if !user_completed
                && !is_requesting_user
                && daily_scores.iter().any(|d| d.date == today)
            {
                None
            } else {
                Some(round2(f64::from(total_guesses) / f64::from(day_count)))
            };

            let has_imperfect_day = daily_scores
                .iter()
                .any(|d| d.status == "miss" || d.status == "incomplete");

            Some(WeeklyPlayerScore {
                display_name,
                daily_scores,
                current_avg,
                total_guesses,
                qualified: !has_imperfect_day,
            })
        })
        .collect();

    current_week.sort_by(|a, b| {
        a.current_avg
            .partial_cmp(&b.current_avg)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    current_week
}

fn build_previous_week(
    prev_map: std::collections::BTreeMap<String, Vec<(NaiveDate, i32, String)>>,
    prev_week_days: &[NaiveDate],
) -> Vec<PreviousWeekPlayerScore> {
    let mut previous_week: Vec<PreviousWeekPlayerScore> = prev_map
        .into_iter()
        .map(|(display_name, scores)| {
            let mut has_imperfect_day = false;

            let total_guesses: i32 = prev_week_days
                .iter()
                .map(|&date| {
                    if let Some((_, score, _)) = scores.iter().find(|(d, _, _)| *d == date) {
                        *score
                    } else {
                        has_imperfect_day = true;
                        MISS_SCORE
                    }
                })
                .sum();

            let avg = round2(f64::from(total_guesses) / f64::from(DAYS_PER_WEEK));
            let qualified = avg <= QUALIFYING_AVG && !has_imperfect_day;

            PreviousWeekPlayerScore {
                display_name,
                total_guesses,
                avg,
                qualified,
            }
        })
        .collect();

    previous_week.sort_by(|a, b| {
        a.avg
            .partial_cmp(&b.avg)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    previous_week
}

pub async fn fetch_leaderboard(
    pool: &PgPool,
    today: chrono::NaiveDate,
    requesting_user_id: Uuid,
) -> Result<LeaderboardResponse, sqlx::Error> {
    use chrono::Datelike;

    let days_since_monday = i64::from(today.weekday().num_days_from_monday());
    let week_start = today - chrono::Duration::days(days_since_monday);
    let week_end = week_start + chrono::Duration::days(6);
    let prev_week_start = week_start - chrono::Duration::days(7);
    let prev_week_end = week_start - chrono::Duration::days(1);

    let user_completed: bool = sqlx::query_file_scalar!(
        "queries/gmlw/get_user_completed.sql",
        requesting_user_id,
        today
    )
    .fetch_one(pool)
    .await?
    .unwrap_or(false);

    let rows = sqlx::query_file!(
        "queries/gmlw/get_current_week_scores.sql",
        week_start,
        today
    )
    .fetch_all(pool)
    .await?;

    let mut player_map: PlayerScoreMap = std::collections::BTreeMap::new();

    for row in &rows {
        let status = outcome(&row.game_status);
        player_map
            .entry((
                row.user_id,
                row.display_name
                    .clone()
                    .unwrap_or_else(|| "Unknown".to_string()),
            ))
            .or_default()
            .push((row.date, row.score.unwrap_or(7), status));
    }

    let incomplete_rows =
        sqlx::query_file!("queries/gmlw/get_incomplete_days.sql", week_start, today)
            .fetch_all(pool)
            .await?;

    let incomplete_days: Vec<(String, chrono::NaiveDate)> = incomplete_rows
        .into_iter()
        .map(|row| {
            (
                row.display_name.unwrap_or_else(|| "Unknown".to_string()),
                row.date,
            )
        })
        .collect();

    let days_so_far: Vec<chrono::NaiveDate> = (0..=days_since_monday)
        .map(|i| week_start + chrono::Duration::days(i))
        .collect();

    // Fetch previous week data and build lookup map
    let prev_rows = sqlx::query_file!(
        "queries/gmlw/get_previous_week_scores.sql",
        prev_week_start,
        prev_week_end
    )
    .fetch_all(pool)
    .await?;

    let mut prev_map: std::collections::BTreeMap<String, Vec<(chrono::NaiveDate, i32, String)>> =
        std::collections::BTreeMap::new();

    for row in &prev_rows {
        let status = if row.game_status == "won" {
            "won".to_string()
        } else {
            "lost".to_string()
        };
        prev_map
            .entry(
                row.display_name
                    .clone()
                    .unwrap_or_else(|| "Unknown".to_string()),
            )
            .or_default()
            .push((row.date, row.score.unwrap_or(7), status));
    }

    let prev_week_days: Vec<chrono::NaiveDate> = (0..7)
        .map(|i| prev_week_start + chrono::Duration::days(i))
        .collect();

    let current_week = build_current_week(
        player_map,
        &days_so_far,
        &incomplete_days,
        today,
        user_completed,
        requesting_user_id,
    );

    let previous_week = build_previous_week(prev_map, &prev_week_days);

    Ok(LeaderboardResponse {
        week_start,
        week_end,
        current_week,
        previous_week,
    })
}
