use crate::mini_crossword::candidates::ClueContext;
use crate::mini_crossword::db::{
    crossword_puzzle_exists, fetch_clue_contexts, get_crossword_puzzle_id_by_date,
    get_or_create_crossword_puzzle, get_words_missing_hints, insert_crossword_word,
    update_crossword_word_hint,
};
use crate::mini_crossword::generator::generate_crossword;
use crate::mini_crossword::hints::generate_hints;
use crate::mini_crossword::llm::LlmGuard;
use crate::mini_crossword::types::NewCrosswordWord;
use chrono::{DateTime, Duration, NaiveDate, NaiveDateTime, Timelike, Utc};
use sqlx::PgPool;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::time::sleep;

/// Computes the next UTC occurrence of the target time
fn next_run_utc(now: DateTime<Utc>, target_hour: u32, target_minute: u32) -> NaiveDateTime {
    if now.hour() < target_hour || (now.hour() == target_hour && now.minute() < target_minute) {
        now.date_naive()
            .and_hms_opt(target_hour, target_minute, 0)
            .unwrap()
    } else {
        (now.date_naive() + Duration::days(1))
            .and_hms_opt(target_hour, target_minute, 0)
            .unwrap()
    }
}

/// Converts the remaining interval to a sleep duration, flooring at one second
/// so a target time already passed cannot produce a tight loop
fn sleep_duration_for(next_run: NaiveDateTime, now: NaiveDateTime) -> std::time::Duration {
    (next_run - now)
        .to_std()
        .unwrap_or_else(|_| std::time::Duration::from_secs(1))
}

/// Dates covered by the startup check: a +/- 24 hour window
fn startup_window(now: DateTime<Utc>) -> Vec<NaiveDate> {
    let start_date = (now - Duration::hours(24)).date_naive();
    let end_date = (now + Duration::hours(24)).date_naive();

    let mut dates = Vec::new();
    let mut current = start_date;
    while current <= end_date {
        dates.push(current);
        current = current.succ_opt().expect("failed to calculate next date");
    }
    dates
}

/// Runs a daily scheduler that triggers at a specific UTC time
/// Performs a startup check for a 48-hour window to ensure puzzles
/// are available for all client timezones (e.g., UTC-12 to UTC+14)
/// Callback receives whole batch
pub async fn run_daily_scheduler<F, Fut>(
    pool: Arc<PgPool>,
    target_hour: u32,
    target_minute: u32,
    name: &str,
    mut generate_fn: F,
) where
    F: FnMut(Arc<PgPool>, Vec<NaiveDate>) -> Fut + Send + 'static,
    Fut: std::future::Future<Output = ()> + Send,
{
    let dates = startup_window(Utc::now());
    tracing::info!("{name} scheduler: startup check for {} dates", dates.len());
    generate_fn(pool.clone(), dates).await;

    loop {
        let now = Utc::now();
        let next_run = next_run_utc(now, target_hour, target_minute);
        let sleep_duration = sleep_duration_for(next_run, now.naive_utc());

        tracing::info!(
            "scheduler: sleeping for {:?} until {:02}:{:02} UTC",
            sleep_duration,
            target_hour,
            target_minute
        );

        sleep(sleep_duration).await;

        let today = Utc::now().date_naive();
        let tomorrow = today.succ_opt().expect("failed to calculate tomorrow");

        tracing::info!(
            "scheduler: STARTING generation for {} and {}",
            today,
            tomorrow
        );
        generate_fn(pool.clone(), vec![today, tomorrow]).await;
        tracing::info!("scheduler: FINISHED generation batch");
    }
}

async fn count_puzzle_words(pool: &PgPool, puzzle_id: i32) -> i64 {
    let word_count: (i64,) =
        sqlx::query_as("SELECT COUNT(*) FROM mini_crossword_words WHERE puzzle_id = $1")
            .bind(puzzle_id)
            .fetch_one(pool)
            .await
            .unwrap_or((0,));
    word_count.0
}

/// What a date may need
enum CrosswordWork {
    Skip,
    Backfill {
        puzzle_id: i32,
        missing: Vec<(String, String)>,
    },
    Fresh,
}

async fn plan_crossword_work(pool: &PgPool, date: NaiveDate) -> CrosswordWork {
    let puzzle_exists = match crossword_puzzle_exists(pool, date).await {
        Ok(exists) => exists,
        Err(e) => {
            tracing::error!(
                "generate_daily_crossword: failed to check puzzle existence: {}",
                e
            );
            return CrosswordWork::Skip;
        }
    };

    if !puzzle_exists {
        return CrosswordWork::Fresh;
    }

    let puzzle_id = match get_crossword_puzzle_id_by_date(pool, date).await {
        Ok(Some(id)) => id,
        Ok(None) => {
            tracing::error!(
                "generate_daily_crossword: puzzle exists but ID not found for {}",
                date
            );
            return CrosswordWork::Skip;
        }
        Err(e) => {
            tracing::error!("generate_daily_crossword: failed to fetch puzzle ID: {}", e);
            return CrosswordWork::Skip;
        }
    };

    if count_puzzle_words(pool, puzzle_id).await == 0 {
        tracing::warn!(
            "generate_daily_crossword: puzzle for {} exists but has 0 words (orphaned). Deleting and regenerating.",
            date
        );
        let _ = sqlx::query!(
            "DELETE FROM mini_crossword_puzzles WHERE id = $1",
            puzzle_id
        )
        .execute(pool)
        .await;
        return CrosswordWork::Fresh;
    }

    match get_words_missing_hints(pool, puzzle_id).await {
        Ok(missing) if missing.is_empty() => {
            tracing::info!(
                "generate_daily_crossword: puzzle for {} already exists and has all hints. Skipping.",
                date
            );
            CrosswordWork::Skip
        }
        Ok(missing) => CrosswordWork::Backfill { puzzle_id, missing },
        Err(e) => {
            tracing::error!(
                "generate_daily_crossword: failed to check for missing hints: {}",
                e
            );
            CrosswordWork::Skip
        }
    }
}

/// Plans every date, then runs the whole batch under single LLM session
pub async fn generate_crosswords_for_dates(
    pool: &PgPool,
    dates: &[NaiveDate],
    llama_bin_path: &str,
    llama_model_path: &str,
    llama_port: u16,
) {
    let mut plan = Vec::new();
    for &date in dates {
        let work = plan_crossword_work(pool, date).await;
        if !matches!(work, CrosswordWork::Skip) {
            plan.push((date, work));
        }
    }

    if plan.is_empty() {
        tracing::info!("generate_crosswords_for_dates: all dates already complete");
        return;
    }

    let guard = match LlmGuard::new(llama_bin_path, llama_model_path, llama_port).await {
        Ok(g) => g,
        Err(e) => {
            tracing::error!(
                "generate_crosswords_for_dates: LLM unavailable, deferring {} date(s): {}",
                plan.len(),
                e
            );
            return;
        }
    };

    for (date, work) in plan {
        match work {
            CrosswordWork::Skip => {}
            CrosswordWork::Backfill { puzzle_id, missing } => {
                backfill_hints(pool, puzzle_id, date, &missing, &guard).await;
            }
            CrosswordWork::Fresh => generate_fresh(pool, date, &guard).await,
        }
    }

    guard.shutdown().await;
}

/// Single-date entry point the dev handler and tests
pub async fn generate_daily_crossword(
    pool: &PgPool,
    date: NaiveDate,
    llama_bin_path: &str,
    llama_model_path: &str,
    llama_port: u16,
) {
    generate_crosswords_for_dates(pool, &[date], llama_bin_path, llama_model_path, llama_port)
        .await;
}

/// Clue contexts for these words, using the stored definition when a word has
/// no dictionary sense row.
async fn clue_contexts(pool: &PgPool, words_and_defs: &[(&str, &str)]) -> Vec<ClueContext> {
    let words: Vec<String> = words_and_defs
        .iter()
        .map(|(w, _)| (*w).to_string())
        .collect();
    let fetched = match fetch_clue_contexts(pool, &words).await {
        Ok(rows) => rows,
        Err(e) => {
            tracing::error!("clue_contexts: dictionary lookup failed: {e}");
            Vec::new()
        }
    };
    let by_word: HashMap<String, ClueContext> = fetched
        .into_iter()
        .map(|c| (c.word.to_lowercase(), c))
        .collect();
    words_and_defs
        .iter()
        .map(|(w, d)| {
            by_word
                .get(&w.to_lowercase())
                .cloned()
                .unwrap_or_else(|| ClueContext::new(w, d))
        })
        .collect()
}

async fn backfill_hints(
    pool: &PgPool,
    puzzle_id: i32,
    date: NaiveDate,
    missing: &[(String, String)],
    guard: &LlmGuard,
) {
    tracing::info!(
        "generate_daily_crossword: backfilling {} missing hints for {}",
        missing.len(),
        date
    );

    let pairs: Vec<(&str, &str)> = missing
        .iter()
        .map(|(w, d)| (w.as_str(), d.as_str()))
        .collect();
    let contexts = clue_contexts(pool, &pairs).await;
    let hints_map = generate_hints(guard, &contexts).await;

    for (word, _def) in missing {
        let upper_word = word.to_uppercase();
        if let Some(hint) = hints_map.get(&upper_word)
            && let Err(e) = update_crossword_word_hint(pool, puzzle_id, word, hint).await
        {
            tracing::error!(
                "generate_daily_crossword: failed to update hint for '{}': {}",
                word,
                e
            );
        }
    }

    tracing::info!(
        "generate_daily_crossword: hint backfill complete for {}",
        date
    );
}

async fn generate_fresh(pool: &PgPool, date: NaiveDate, guard: &LlmGuard) {
    tracing::info!(
        "generate_daily_crossword: starting fresh generation for {}",
        date
    );

    let Some(crossword) = generate_crossword(pool).await else {
        tracing::error!("generate_daily_crossword: failed to generate grid");
        return;
    };

    let puzzle = match get_or_create_crossword_puzzle(pool, date).await {
        Ok(p) => p,
        Err(e) => {
            tracing::error!(
                "generate_daily_crossword: failed to get/create puzzle: {}",
                e
            );
            return;
        }
    };

    let words_and_defs: Vec<(&str, &str)> = crossword
        .placed_words
        .iter()
        .map(|w| (w.word.as_str(), w.definition.as_str()))
        .collect();

    tracing::info!(
        "generate_daily_crossword: requesting hints for {} words",
        words_and_defs.len()
    );

    let contexts = clue_contexts(pool, &words_and_defs).await;
    let hints_map: HashMap<String, String> = generate_hints(guard, &contexts).await;

    tracing::info!(
        "generate_daily_crossword: received {} hints",
        hints_map.len()
    );

    for word in &crossword.placed_words {
        let (Ok(start_row), Ok(start_col)) =
            (i32::try_from(word.start_row), i32::try_from(word.start_col))
        else {
            tracing::error!(
                "generate_daily_crossword: word '{}' has out-of-range coordinates",
                word.word
            );
            continue;
        };

        let upper_word = word.word.to_uppercase();
        let hint = hints_map.get(&upper_word).cloned();

        let new_word = NewCrosswordWord {
            puzzle_id: puzzle.id,
            word: &word.word,
            definition: &word.definition,
            hint: hint.as_deref(),
            start_row,
            start_col,
            direction: word.direction.as_str(),
        };

        if let Err(e) = insert_crossword_word(pool, &new_word).await {
            tracing::error!(
                "generate_daily_crossword: failed to insert word '{}': {}",
                word.word,
                e
            );
        }
    }

    tracing::info!(
        "Crossword puzzle for {} (day {}) ready",
        date,
        puzzle.day_number
    );
}
