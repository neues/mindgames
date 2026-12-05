use mindgames::config::WORDNET_DIR;
use mindgames::dictionary;
use sqlx::postgres::PgPoolOptions;
use std::env;
use std::path::Path;

#[tokio::main]
async fn main() {
    let database_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");

    if let Err(e) = run_seed(database_url, WORDNET_DIR.to_string()).await {
        eprintln!("Error: Word seeding failed: {e}");
        eprintln!("The backend service will NOT start until the database is correctly seeded.");
        std::process::exit(1); // Fails the deployment
    }
}

async fn run_seed(
    database_url: String,
    wordnet_dir: String,
) -> Result<(), Box<dyn std::error::Error>> {
    let pool = PgPoolOptions::new()
        .max_connections(2)
        .connect(&database_url)
        .await?;

    let refresh = env::var("WORDS_CSV_REFRESH").is_ok_and(|v| v == "1");

    if !Path::new(&wordnet_dir).is_dir() {
        println!("Warning: wordnet directory not found at {wordnet_dir}. Skipping seed.");
        return Ok(());
    }

    let entries = dictionary::collect(Path::new(&wordnet_dir))?;
    let words: Vec<String> = entries.iter().map(|e| e.word.clone()).collect();

    let missing_count = sqlx::query_file_scalar!(
        "queries/words/count_missing_definitions_for_words.sql",
        &words
    )
    .fetch_one(&pool)
    .await?
    .unwrap_or(0);

    if !refresh && missing_count == 0 {
        println!(
            "All {} dictionary words have definitions. Skipping seed.",
            entries.len()
        );
        return Ok(());
    }
    println!(
        "{missing_count} of {} dictionary words missing definitions. Seeding/updating from {wordnet_dir}...",
        entries.len()
    );

    let mut tx = pool.begin().await?;
    let mut inserted = 0;

    for (i, entry) in entries.iter().enumerate() {
        if refresh {
            sqlx::query_file!(
                "queries/words/upsert_word_refresh.sql",
                &entry.word,
                entry.is_proper_noun,
                entry.popularity
            )
            .execute(&mut *tx)
            .await?;

            sqlx::query_file!("queries/words/delete_word_definitions.sql", &entry.word)
                .execute(&mut *tx)
                .await?;
        } else {
            sqlx::query_file!(
                "queries/words/upsert_word.sql",
                &entry.word,
                entry.is_proper_noun,
                entry.popularity
            )
            .execute(&mut *tx)
            .await?;

            let has_defs =
                sqlx::query_file_scalar!("queries/words/word_has_definitions.sql", &entry.word)
                    .fetch_one(&mut *tx)
                    .await?
                    .unwrap_or(false);

            if has_defs {
                continue;
            }
        }

        let pos = entry.pos.to_string();
        sqlx::query_file!(
            "queries/words/insert_word_definition.sql",
            &entry.word,
            1_i32,
            &entry.definition,
            &pos,
            entry.sense_key.as_deref(),
            &entry.synonyms
        )
        .execute(&mut *tx)
        .await?;
        inserted += 1;

        if (i + 1) % 5000 == 0 {
            println!("  {}/{} words processed", i + 1, entries.len());
        }
    }

    tx.commit().await?;

    println!("Successfully seeded/updated {inserted} words.");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_run_seed_returns_err_on_invalid_database_url() {
        let invalid_db_url = "invalid_scheme://localhost/db".to_string();
        let dummy_wordnet_dir = WORDNET_DIR.to_string();

        let result = run_seed(invalid_db_url, dummy_wordnet_dir).await;

        assert!(
            result.is_err(),
            "run_seed must return an Err when the database connection fails, allowing main() to catch it and exit gracefully"
        );
    }
}
