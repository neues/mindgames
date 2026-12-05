use crate::mini_crossword::db::{
    MiniWeekTimeRow, get_mini_week_incomplete_sessions, get_mini_week_times,
};
use crate::mini_crossword::types::{
    MiniDailyTime, MiniIncompleteSessionRow, MiniLeaderboardResponse, MiniWeeklyPlayerTime,
};
use crate::types::AppState;
use crate::utils::client_date;
use axum::{Json, extract::State, http::StatusCode, response::IntoResponse};
use axum_extra::extract::cookie::CookieJar;
use chrono::{Datelike, NaiveDate};
use std::collections::HashMap;
use uuid::Uuid;

/// Penalty and cap applied to missed, incomplete, and over-limit days.
const MAX_TIME_SECONDS: i32 = 600;

fn week_dates(start: NaiveDate, end: NaiveDate, cutoff_date: NaiveDate) -> Vec<NaiveDate> {
    let mut dates = Vec::new();
    let mut current = start;
    while current <= end && current <= cutoff_date {
        dates.push(current);
        current += chrono::Duration::days(1);
    }
    dates
}

fn build_daily_times(dates: &[NaiveDate]) -> Vec<MiniDailyTime> {
    dates
        .iter()
        .map(|d| MiniDailyTime {
            date: d.format("%Y-%m-%d").to_string(),
            time: None,
            status: "missed".to_string(),
        })
        .collect()
}

fn build_week_data(
    rows: &[MiniWeekTimeRow],
    incomplete: &[MiniIncompleteSessionRow],
    start: NaiveDate,
    end: NaiveDate,
    cutoff_date: NaiveDate,
    today: NaiveDate,
) -> Vec<MiniWeeklyPlayerTime> {
    let dates = week_dates(start, end, cutoff_date);
    let mut players_map: HashMap<Uuid, MiniWeeklyPlayerTime> = HashMap::new();

    // Initialize all players from completed rows
    for row in rows {
        players_map
            .entry(row.user_id)
            .or_insert_with(|| MiniWeeklyPlayerTime {
                display_name: row
                    .display_name
                    .clone()
                    .unwrap_or_else(|| "Unknown".to_string()),
                daily_times: build_daily_times(&dates),
                average_time: None,
            });
    }

    // Fill in completed times
    for row in rows {
        if let Some(player) = players_map.get_mut(&row.user_id) {
            let date_str = row.date.format("%Y-%m-%d").to_string();
            if let Some(dt) = player.daily_times.iter_mut().find(|d| d.date == date_str) {
                let raw_time = row.time.unwrap_or(0);
                if raw_time > MAX_TIME_SECONDS {
                    dt.time = Some(MAX_TIME_SECONDS);
                    dt.status = "over_limit".to_string();
                } else {
                    dt.time = Some(raw_time);
                    dt.status = "completed".to_string();
                }
            }
        }
    }

    // Mark incomplete sessions
    for incomplete_row in incomplete {
        let date_str = incomplete_row.date.format("%Y-%m-%d").to_string();
        let player = players_map
            .entry(incomplete_row.user_id)
            .or_insert_with(|| MiniWeeklyPlayerTime {
                display_name: incomplete_row
                    .display_name
                    .clone()
                    .unwrap_or_else(|| "Unknown".to_string()),
                daily_times: build_daily_times(&dates),
                average_time: None,
            });

        if let Some(dt) = player.daily_times.iter_mut().find(|d| d.date == date_str) {
            if incomplete_row.date < today {
                dt.time = Some(MAX_TIME_SECONDS);
                dt.status = "incomplete".to_string();
            } else {
                dt.status = "in_progress".to_string();
            }
        }
    }

    // Set penalty time on all remaining missed days
    for player in players_map.values_mut() {
        for (dt, &date) in player.daily_times.iter_mut().zip(&dates) {
            if dt.status == "missed" {
                if date < today {
                    dt.time = Some(MAX_TIME_SECONDS);
                } else {
                    dt.status = "in_progress".to_string();
                }
            }
        }
    }

    // Calculate averages (only include completed/incomplete/over_limit days, not pending)
    let mut players: Vec<MiniWeeklyPlayerTime> = players_map.into_values().collect();
    for p in &mut players {
        let mut total: i32 = 0;
        let mut count: i32 = 0;
        for dt in &p.daily_times {
            if dt.status != "pending"
                && let Some(t) = dt.time
            {
                total += t;
                count += 1;
            }
        }
        if count > 0 {
            p.average_time = Some(f64::from(total) / f64::from(count));
        }
    }

    players.sort_by(|a, b| {
        let a_avg = a.average_time.unwrap_or(f64::MAX);
        let b_avg = b.average_time.unwrap_or(f64::MAX);
        a_avg
            .partial_cmp(&b_avg)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    players
}

pub async fn get_mini_leaderboard(
    State(state): State<AppState>,
    jar: CookieJar,
) -> impl IntoResponse {
    let today = client_date(Some(&jar));

    let current_week_start =
        today - chrono::Duration::days(i64::from(today.weekday().num_days_from_monday()));
    let current_week_end = current_week_start + chrono::Duration::days(6);

    let previous_week_start = current_week_start - chrono::Duration::days(7);
    let previous_week_end = current_week_start - chrono::Duration::days(1);

    let current_rows = get_mini_week_times(&state.pool, current_week_start, current_week_end)
        .await
        .unwrap_or_default();
    let previous_rows = get_mini_week_times(&state.pool, previous_week_start, previous_week_end)
        .await
        .unwrap_or_default();

    let incomplete_current =
        get_mini_week_incomplete_sessions(&state.pool, current_week_start, current_week_end)
            .await
            .unwrap_or_default();
    let incomplete_previous =
        get_mini_week_incomplete_sessions(&state.pool, previous_week_start, previous_week_end)
            .await
            .unwrap_or_default();

    let response = MiniLeaderboardResponse {
        week_start: current_week_start.format("%Y-%m-%d").to_string(),
        week_end: current_week_end.format("%Y-%m-%d").to_string(),
        current_week: build_week_data(
            &current_rows,
            &incomplete_current,
            current_week_start,
            current_week_end,
            today,
            today,
        ),
        previous_week: build_week_data(
            &previous_rows,
            &incomplete_previous,
            previous_week_start,
            previous_week_end,
            previous_week_end,
            today,
        ),
    };

    (StatusCode::OK, Json(response))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_time_cap_applied() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 13).unwrap();
        let today = end + chrono::Duration::days(1); // Tomorrow

        let rows = vec![MiniWeekTimeRow {
            user_id,
            display_name: Some("TestPlayer".to_string()),
            date: start,
            time: Some(750), // 12.5 minutes, should be capped to 600
        }];

        let players = build_week_data(&rows, &[], start, end, start, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];
        assert_eq!(player.daily_times[0].time, Some(600));
        assert_eq!(player.daily_times[0].status, "over_limit");
    }

    #[test]
    fn test_missed_days_count_as_max_time() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 9).unwrap(); // 3 days
        let today = end + chrono::Duration::days(1); // Tomorrow

        // Player completed only 1 day, missed 2 days
        let rows = vec![MiniWeekTimeRow {
            user_id,
            display_name: Some("TestPlayer".to_string()),
            date: start,
            time: Some(120), // 2 minutes
        }];

        let players = build_week_data(&rows, &[], start, end, end, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];

        // Day 1: completed at 120s
        assert_eq!(player.daily_times[0].time, Some(120));
        assert_eq!(player.daily_times[0].status, "completed");

        // Day 2: missed, should be 600s
        assert_eq!(player.daily_times[1].time, Some(600));
        assert_eq!(player.daily_times[1].status, "missed");

        // Day 3: missed, should be 600s
        assert_eq!(player.daily_times[2].time, Some(600));
        assert_eq!(player.daily_times[2].status, "missed");

        // Average: (120 + 600 + 600) / 3 = 440
        assert_eq!(player.average_time, Some(440.0));
    }

    #[test]
    fn test_incomplete_days_count_as_max_time() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 8).unwrap(); // 2 days
        let today = end + chrono::Duration::days(1); // Tomorrow

        // Player completed day 1, has incomplete session on day 2
        let rows = vec![MiniWeekTimeRow {
            user_id,
            display_name: Some("TestPlayer".to_string()),
            date: start,
            time: Some(180), // 3 minutes
        }];

        let incomplete = vec![MiniIncompleteSessionRow {
            user_id,
            date: start + chrono::Duration::days(1),
            display_name: Some("TestPlayer".to_string()),
        }];

        let players = build_week_data(&rows, &incomplete, start, end, end, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];

        // Day 1: completed at 180s
        assert_eq!(player.daily_times[0].time, Some(180));
        assert_eq!(player.daily_times[0].status, "completed");

        // Day 2: incomplete, should be 600s
        assert_eq!(player.daily_times[1].time, Some(600));
        assert_eq!(player.daily_times[1].status, "incomplete");

        // Average: (180 + 600) / 2 = 390
        assert_eq!(player.average_time, Some(390.0));
    }

    #[test]
    fn test_all_missed_days_average_is_max_time() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 9).unwrap(); // 3 days
        let today = end + chrono::Duration::days(1); // Tomorrow

        // Player has an incomplete session (so they appear in the map) but no completed days
        let incomplete = vec![MiniIncompleteSessionRow {
            user_id,
            date: start,
            display_name: Some("TestPlayer".to_string()),
        }];

        let players = build_week_data(&[], &incomplete, start, end, end, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];

        // All 3 days should be 600s (1 incomplete + 2 missed)
        for dt in &player.daily_times {
            assert_eq!(dt.time, Some(600));
        }

        // Average: (600 + 600 + 600) / 3 = 600
        assert_eq!(player.average_time, Some(600.0));
    }

    #[test]
    fn test_today_incomplete_is_in_progress() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 8).unwrap(); // 2 days
        let today = end; // Today is the last day of the range

        // Player completed day 1, has incomplete session on day 2 (today)
        let rows = vec![MiniWeekTimeRow {
            user_id,
            display_name: Some("TestPlayer".to_string()),
            date: start,
            time: Some(180),
        }];

        let incomplete = vec![MiniIncompleteSessionRow {
            user_id,
            date: end, // Today
            display_name: Some("TestPlayer".to_string()),
        }];

        let players = build_week_data(&rows, &incomplete, start, end, end, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];

        // Day 1: completed at 180s
        assert_eq!(player.daily_times[0].time, Some(180));
        assert_eq!(player.daily_times[0].status, "completed");

        // Day 2 (today): in_progress, time should be None
        assert_eq!(player.daily_times[1].time, None);
        assert_eq!(player.daily_times[1].status, "in_progress");

        // Average: only includes day 1, so 180
        assert_eq!(player.average_time, Some(180.0));
    }

    #[test]
    fn test_today_unstarted_is_in_progress() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 9).unwrap(); // 3 days
        let today = end; // Today is the last day

        // Player completed only day 1, missed day 2, unstarted day 3 (today)
        let rows = vec![MiniWeekTimeRow {
            user_id,
            display_name: Some("TestPlayer".to_string()),
            date: start,
            time: Some(120),
        }];

        let players = build_week_data(&rows, &[], start, end, end, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];

        // Day 1: completed
        assert_eq!(player.daily_times[0].time, Some(120));
        assert_eq!(player.daily_times[0].status, "completed");

        // Day 2 (past): missed, penalty
        assert_eq!(player.daily_times[1].time, Some(600));
        assert_eq!(player.daily_times[1].status, "missed");

        // Day 3 (today): in_progress, no penalty
        assert_eq!(player.daily_times[2].time, None);
        assert_eq!(player.daily_times[2].status, "in_progress");

        // Average: (120 + 600) / 2 = 360
        assert_eq!(player.average_time, Some(360.0));
    }

    #[test]
    fn test_past_incomplete_is_incomplete() {
        let user_id = Uuid::new_v4();
        let start = NaiveDate::from_ymd_opt(2026, 9, 7).unwrap();
        let end = NaiveDate::from_ymd_opt(2026, 9, 8).unwrap(); // 2 days
        let today = end + chrono::Duration::days(1); // Tomorrow, so both days are past

        // Player has incomplete session on day 1 (past)
        let incomplete = vec![MiniIncompleteSessionRow {
            user_id,
            date: start,
            display_name: Some("TestPlayer".to_string()),
        }];

        let players = build_week_data(&[], &incomplete, start, end, end, today);

        assert_eq!(players.len(), 1);
        let player = &players[0];

        // Day 1 (past): incomplete, penalty
        assert_eq!(player.daily_times[0].time, Some(600));
        assert_eq!(player.daily_times[0].status, "incomplete");

        // Day 2 (past): missed, penalty
        assert_eq!(player.daily_times[1].time, Some(600));
        assert_eq!(player.daily_times[1].status, "missed");

        // Average: (600 + 600) / 2 = 600
        assert_eq!(player.average_time, Some(600.0));
    }
}
