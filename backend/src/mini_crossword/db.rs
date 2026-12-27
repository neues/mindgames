use crate::mini_crossword::candidates::ClueContext;
use crate::mini_crossword::types::{
    CrosswordPuzzle, CrosswordWord, MiniCrosswordSession, MiniIncompleteSessionRow,
    NewCrosswordWord,
};
use chrono::NaiveDate;
use sqlx::PgPool;
use uuid::Uuid;

pub async fn get_or_create_crossword_session(
    pool: &PgPool,
    user_id: Uuid,
    puzzle_id: i32,
) -> Result<MiniCrosswordSession, sqlx::Error> {
    sqlx::query_file_as!(
        MiniCrosswordSession,
        "queries/mini_crossword/get_or_create_session.sql",
        user_id,
        puzzle_id
    )
    .fetch_one(pool)
    .await
}

pub async fn get_crossword_session(
    pool: &PgPool,
    user_id: Uuid,
    puzzle_id: i32,
) -> Result<Option<MiniCrosswordSession>, sqlx::Error> {
    sqlx::query_file_as!(
        MiniCrosswordSession,
        "queries/mini_crossword/get_session.sql",
        user_id,
        puzzle_id
    )
    .fetch_optional(pool)
    .await
}

pub async fn complete_crossword_session(
    pool: &PgPool,
    session_id: Uuid,
) -> Result<(), sqlx::Error> {
    sqlx::query_file!("queries/mini_crossword/complete_session.sql", session_id)
        .execute(pool)
        .await?;

    Ok(())
}

pub async fn update_session_grid(
    pool: &PgPool,
    session_id: Uuid,
    grid: &serde_json::Value,
    time_taken_seconds: Option<i32>,
) -> Result<MiniCrosswordSession, sqlx::Error> {
    sqlx::query_file_as!(
        MiniCrosswordSession,
        "queries/mini_crossword/update_session_grid.sql",
        grid,
        session_id,
        time_taken_seconds
    )
    .fetch_one(pool)
    .await
}

pub async fn get_or_create_crossword_puzzle(
    pool: &PgPool,
    date: NaiveDate,
) -> Result<CrosswordPuzzle, sqlx::Error> {
    sqlx::query_file_as!(
        CrosswordPuzzle,
        "queries/mini_crossword/get_or_create_puzzle.sql",
        date
    )
    .fetch_one(pool)
    .await
}

pub async fn get_crossword_words(
    pool: &PgPool,
    puzzle_id: i32,
) -> Result<Vec<CrosswordWord>, sqlx::Error> {
    sqlx::query_file_as!(
        CrosswordWord,
        "queries/mini_crossword/get_words_by_puzzle_id.sql",
        puzzle_id
    )
    .fetch_all(pool)
    .await
}

pub async fn insert_crossword_word(
    pool: &PgPool,
    word: &NewCrosswordWord<'_>,
) -> Result<(), sqlx::Error> {
    sqlx::query_file!(
        "queries/mini_crossword/insert_words.sql",
        word.puzzle_id,
        word.word,
        word.definition,
        word.hint,
        word.start_row,
        word.start_col,
        word.direction
    )
    .execute(pool)
    .await?;

    Ok(())
}

// used in dev only
#[cfg(debug_assertions)]
pub async fn delete_crossword_words(pool: &PgPool, puzzle_id: i32) -> Result<(), sqlx::Error> {
    sqlx::query_file!(
        "queries/mini_crossword/delete_crossword_words.sql",
        puzzle_id
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn get_words_missing_hints(
    pool: &PgPool,
    puzzle_id: i32,
) -> Result<Vec<(String, String)>, sqlx::Error> {
    let records = sqlx::query!(
        r#"
        SELECT word, definition
        FROM mini_crossword_words
        WHERE puzzle_id = $1 AND (hint IS NULL OR TRIM(hint) = '')
        "#,
        puzzle_id
    )
    .fetch_all(pool)
    .await?;

    Ok(records
        .into_iter()
        .map(|r| (r.word, r.definition))
        .collect())
}

pub async fn update_crossword_word_hint(
    pool: &PgPool,
    puzzle_id: i32,
    word: &str,
    hint: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        r#"
        UPDATE mini_crossword_words
        SET hint = $3
        WHERE puzzle_id = $1 AND word = $2
        "#,
        puzzle_id,
        word,
        hint
    )
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn crossword_puzzle_exists(pool: &PgPool, date: NaiveDate) -> Result<bool, sqlx::Error> {
    let exists = sqlx::query_file_scalar!("queries/mini_crossword/puzzle_exists_by_date.sql", date)
        .fetch_one(pool)
        .await?
        .unwrap_or(false);

    Ok(exists)
}

pub async fn get_crossword_puzzle_id_by_date(
    pool: &PgPool,
    date: NaiveDate,
) -> Result<Option<i32>, sqlx::Error> {
    let id = sqlx::query_file_scalar!("queries/mini_crossword/get_puzzle_id_by_date.sql", date)
        .fetch_optional(pool)
        .await?;

    Ok(id)
}

#[derive(Debug, sqlx::FromRow)]
pub struct MiniDayResultRow {
    pub display_name: Option<String>,
    pub time_taken_seconds: Option<i32>,
}

pub async fn get_mini_day_results(
    pool: &PgPool,
    date: NaiveDate,
    current_user_id: Uuid,
) -> Result<Vec<MiniDayResultRow>, sqlx::Error> {
    sqlx::query_file_as!(
        MiniDayResultRow,
        "queries/mini_crossword/get_day_results.sql",
        date,
        current_user_id
    )
    .fetch_all(pool)
    .await
}

#[derive(Debug, sqlx::FromRow)]
pub struct MiniWeekTimeRow {
    pub user_id: Uuid,
    pub display_name: Option<String>,
    pub date: NaiveDate,
    pub time: Option<i32>,
}

pub async fn get_mini_week_times(
    pool: &PgPool,
    start_date: NaiveDate,
    end_date: NaiveDate,
) -> Result<Vec<MiniWeekTimeRow>, sqlx::Error> {
    sqlx::query_file_as!(
        MiniWeekTimeRow,
        "queries/mini_crossword/get_week_times.sql",
        start_date,
        end_date
    )
    .fetch_all(pool)
    .await
}

pub async fn get_mini_week_incomplete_sessions(
    pool: &PgPool,
    start_date: NaiveDate,
    end_date: NaiveDate,
) -> Result<Vec<MiniIncompleteSessionRow>, sqlx::Error> {
    sqlx::query_file_as!(
        MiniIncompleteSessionRow,
        "queries/mini_crossword/get_week_incomplete_sessions.sql",
        start_date,
        end_date
    )
    .fetch_all(pool)
    .await
}

/// Clue contexts for the given words, one per word from the `position = 1`
/// sense row. Synonyms are pruned on read. Results are ordered by word, not by
/// the input slice; words without a `position = 1` row are omitted.
pub async fn fetch_clue_contexts(
    pool: &PgPool,
    words: &[String],
) -> Result<Vec<ClueContext>, sqlx::Error> {
    let rows = sqlx::query_file!("queries/words/fetch_clue_contexts.sql", words)
        .fetch_all(pool)
        .await?;
    Ok(rows
        .into_iter()
        .map(|r| {
            ClueContext::with_synonyms(
                &r.word,
                &r.definition,
                r.pos,
                &r.synonyms.unwrap_or_default(),
            )
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    // #[ignore] // Requires DATABASE_URL
    #[sqlx::test(migrations = "../postgresql/migrations")]
    async fn test_get_words_missing_hints(pool: PgPool) {
        let puzzle_id = sqlx::query_scalar!(
            "INSERT INTO mini_crossword_puzzles (date, day_number) VALUES ($1, 1) RETURNING id",
            NaiveDate::from_ymd_opt(2024, 1, 1).unwrap()
        )
        .fetch_one(&pool)
        .await
        .unwrap();

        // Insert word with existing hint
        sqlx::query!(
            "INSERT INTO mini_crossword_words (puzzle_id, word, definition, start_row, start_col, direction, hint) VALUES ($1, 'APPLE', 'fruit', 0, 0, 'across', 'red fruit')"
            , puzzle_id
        )
        .execute(&pool)
        .await
        .unwrap();

        // Insert word with NULL hint
        sqlx::query!(
            "INSERT INTO mini_crossword_words (puzzle_id, word, definition, start_row, start_col, direction, hint) VALUES ($1, 'BANANA', 'yellow fruit', 1, 0, 'across', NULL)"
            , puzzle_id
        )
        .execute(&pool)
        .await
        .unwrap();

        // Insert word with empty string hint
        sqlx::query!(
            "INSERT INTO mini_crossword_words (puzzle_id, word, definition, start_row, start_col, direction, hint) VALUES ($1, 'CHERRY', 'red fruit', 2, 0, 'across', '')"
            , puzzle_id
        )
        .execute(&pool)
        .await
        .unwrap();

        let missing = get_words_missing_hints(&pool, puzzle_id).await.unwrap();

        assert_eq!(missing.len(), 2);
        let missing_words: Vec<&str> = missing.iter().map(|(w, _)| w.as_str()).collect();
        assert!(missing_words.contains(&"BANANA"));
        assert!(missing_words.contains(&"CHERRY"));
    }

    // #[ignore] // Requires DATABASE_URL
    #[sqlx::test(migrations = "../postgresql/migrations")]
    async fn test_update_crossword_word_hint(pool: PgPool) {
        let puzzle_id = sqlx::query_scalar!(
            "INSERT INTO mini_crossword_puzzles (date, day_number) VALUES ($1, 1) RETURNING id",
            NaiveDate::from_ymd_opt(2024, 1, 1).unwrap()
        )
        .fetch_one(&pool)
        .await
        .unwrap();

        sqlx::query!(
            "INSERT INTO mini_crossword_words (puzzle_id, word, definition, start_row, start_col, direction, hint) VALUES ($1, 'APPLE', 'fruit', 0, 0, 'across', NULL)"
            , puzzle_id
        )
        .execute(&pool)
        .await
        .unwrap();

        update_crossword_word_hint(&pool, puzzle_id, "APPLE", "red fruit")
            .await
            .unwrap();

        let hint: Option<String> = sqlx::query_scalar!(
            "SELECT hint FROM mini_crossword_words WHERE puzzle_id = $1 AND word = $2",
            puzzle_id,
            "APPLE"
        )
        .fetch_one(&pool)
        .await
        .unwrap();

        assert_eq!(hint, Some("red fruit".to_string()));
    }
}
