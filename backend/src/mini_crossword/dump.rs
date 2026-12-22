use crate::mini_crossword::candidates::{
    Candidate, ClueContext, Generation, Outcome, collect_candidates,
};
use crate::mini_crossword::db::fetch_clue_contexts;
use crate::mini_crossword::judge::{self, Scores};
use sqlx::postgres::PgPoolOptions;
use std::collections::BTreeMap;
use std::env;
use std::time::Duration;

const INTERESTING_WORDS: [&str; 9] = [
    "poser", "anime", "unbar", "undue", "weigh", "emir", "farm", "rant", "user",
];
const RANDOM_WORDS: i32 = 16;
const MIN_POPULARITY: i32 = 45;
const LLAMA_PORT_DEFAULT: u16 = 8081;
const OUTPUT_PATH: &str = "/tmp/clue-candidates.csv";
const PROMPTS_PATH: &str = "/tmp/clue-prompts.csv";
const REQUEST_TIMEOUT_SECS: u64 = 120;

type Metric = (&'static str, fn(&Scores) -> f64);

const EXTRA_METRICS: [Metric; 1] = [("solver", |s| s.solver)]; // unused but has potential
fn fmt_score(value: f64) -> String {
    if value.is_finite() {
        format!("{value:.3}")
    } else {
        String::new()
    }
}

/// Rank of one candidate under a metric, 1 being highest. Equal values share a rank.
fn rank_of(judged: &[Judged<'_>], prompt_index: usize, get: fn(&Scores) -> f64) -> String {
    let Some(i) = judged
        .iter()
        .position(|j| j.candidate.prompt_index == prompt_index)
    else {
        return String::new();
    };
    let value = get(&judged[i].scores);
    if !value.is_finite() {
        return String::new();
    }
    let better = judged.iter().filter(|j| get(&j.scores) > value).count();
    (better + 1).to_string()
}

/// Per-item progress with a remaining-time estimate from the mean item duration.
struct Progress {
    total: u32,
    done: u32,
    started: std::time::Instant,
}

impl Progress {
    fn new(total: usize) -> Self {
        Self {
            total: u32::try_from(total).unwrap_or(u32::MAX),
            done: 0,
            started: std::time::Instant::now(),
        }
    }

    /// Advances one item and renders the counter with estimated time left.
    fn step(&mut self) -> String {
        self.done += 1;
        let elapsed = self.started.elapsed().as_secs();
        let left = u64::from(self.total.saturating_sub(self.done));
        let remaining = elapsed * left / u64::from(self.done);
        format!(
            "[{}/{} ~{} left]",
            self.done,
            self.total,
            format_secs(remaining)
        )
    }
}

/// Renders seconds as `Nm NNs`, or `Ns` under a minute.
fn format_secs(secs: u64) -> String {
    if secs < 60 {
        format!("{secs}s")
    } else {
        format!("{}m {:02}s", secs / 60, secs % 60)
    }
}

pub async fn run() -> Result<(), Box<dyn std::error::Error>> {
    let database_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");
    let port: u16 = env::var("LLAMA_PORT")
        .unwrap_or_else(|_| LLAMA_PORT_DEFAULT.to_string())
        .parse()
        .unwrap_or(LLAMA_PORT_DEFAULT);

    let qwen_id = crate::mini_crossword::llm::llm_model_path()
        .file_stem()
        .and_then(|s| s.to_str())
        .expect("llm model path has no file stem")
        .to_string();

    let pool = PgPoolOptions::new()
        .max_connections(2)
        .connect(&database_url)
        .await?;

    let interesting: Vec<String> = INTERESTING_WORDS.iter().map(ToString::to_string).collect();
    let mut contexts = fetch_clue_contexts(&pool, &interesting).await?;
    let sampled = sample_random_words(&pool, &INTERESTING_WORDS, RANDOM_WORDS).await?;
    contexts.extend(fetch_clue_contexts(&pool, &sampled).await?);

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(REQUEST_TIMEOUT_SECS))
        .build()?;

    let generated = generate_all(&client, port, &qwen_id, &contexts).await;
    write_prompts(&generated)?;

    unload_model(&client, port, &qwen_id).await;
    println!("--- judging with {} ---", judge::decision_model_id());

    let mut writer = csv::WriterBuilder::new().from_path(OUTPUT_PATH)?;
    write_header(&mut writer)?;

    let mut stats: BTreeMap<usize, PromptStats> = BTreeMap::new();
    let mut rows = 0usize;

    let mut judging = Progress::new(generated.len());
    for (ctx, generation) in &generated {
        let judged = judge_word(&client, port, ctx, generation).await;
        let refs: Vec<(&Candidate, judge::Scores)> =
            judged.iter().map(|j| (j.candidate, j.scores)).collect();
        let selected = crate::mini_crossword::hints::select_hint(&refs, &ctx.word, &ctx.definition);
        crate::mini_crossword::hints::report_word(ctx, generation, &refs, selected.as_ref());
        println!("{}", judging.step());
        rows += write_word_rows(
            &mut writer,
            ctx,
            generation,
            &judged,
            selected.as_ref().map(|s| s.hint.as_str()),
            &mut stats,
        )?;
    }

    writer.flush()?;
    println!("\nWrote {rows} prompt rows to {OUTPUT_PATH}");
    println!("Prompt texts: {PROMPTS_PATH}");
    print_summary(&stats);
    Ok(())
}

fn write_header(writer: &mut csv::Writer<std::fs::File>) -> Result<(), Box<dyn std::error::Error>> {
    let mut header: Vec<String> = [
        "word",
        "definition",
        "pos",
        "synonyms",
        "prompt_index",
        "prompt_label",
        "used_definition",
        "outcome",
        "candidate",
        "accurate",
        "ease",
        "ease_rank",
        "easiest",
    ]
    .iter()
    .map(ToString::to_string)
    .collect();
    for (name, _) in EXTRA_METRICS {
        header.push(name.to_string());
        header.push(format!("{name}_rank"));
    }
    header.extend(
        ["selected", "user_good", "user_notes", "raw_response"]
            .iter()
            .map(ToString::to_string),
    );
    writer.write_record(&header)?;
    Ok(())
}

async fn judge_word<'a>(
    client: &reqwest::Client,
    port: u16,
    ctx: &ClueContext,
    generation: &'a Generation,
) -> Vec<Judged<'a>> {
    let mut judged = Vec::new();
    for candidate in &generation.candidates {
        if let Some((scores, raw)) =
            judge::judge_candidate(client, port, &ctx.word, &ctx.definition, candidate).await
        {
            judged.push(Judged {
                candidate,
                scores,
                raw,
            });
        }
    }
    judged.sort_by(|a, b| b.scores.ease.total_cmp(&a.scores.ease));
    judged
}

fn write_word_rows(
    writer: &mut csv::Writer<std::fs::File>,
    ctx: &ClueContext,
    generation: &Generation,
    judged: &[Judged<'_>],
    selected_hint: Option<&str>,
    stats: &mut BTreeMap<usize, PromptStats>,
) -> Result<usize, Box<dyn std::error::Error>> {
    let synonyms = ctx.synonyms.join(", ");
    let mut rows = 0usize;

    for attempt in &generation.attempts {
        let entry = stats.entry(attempt.prompt_index).or_insert(PromptStats {
            label: attempt.prompt_label,
            ..PromptStats::default()
        });
        entry.attempts += 1;
        match attempt.outcome {
            Outcome::Accepted => entry.accepted += 1,
            Outcome::Rejected => entry.rejected += 1,
            Outcome::Duplicate => entry.duplicate += 1,
            Outcome::RequestFailed => entry.failed += 1,
        }

        let position = judged
            .iter()
            .position(|j| j.candidate.prompt_index == attempt.prompt_index);
        let selected = usize::from(selected_hint == Some(attempt.cleaned.as_str()));
        entry.selected += selected;

        let (accurate, ease, rank, easiest, raw, used_def) = match position {
            Some(i) => {
                let j = &judged[i];
                entry.scored += 1;
                entry.sum_accurate += j.scores.accurate;
                entry.sum_ease += j.scores.ease;
                if i == 0 {
                    entry.easiest += 1;
                }
                (
                    format!("{:.3}", j.scores.accurate),
                    format!("{:.3}", j.scores.ease),
                    (i + 1).to_string(),
                    usize::from(i == 0).to_string(),
                    j.raw.clone(),
                    usize::from(j.candidate.used_definition).to_string(),
                )
            }
            None => (
                String::new(),
                String::new(),
                String::new(),
                String::new(),
                attempt.raw.clone(),
                String::new(),
            ),
        };

        let mut metric_cells: Vec<String> = Vec::new();
        for (_, get) in EXTRA_METRICS {
            if let Some(i) = position {
                metric_cells.push(fmt_score(get(&judged[i].scores)));
                metric_cells.push(rank_of(judged, attempt.prompt_index, get));
            } else {
                metric_cells.push(String::new());
                metric_cells.push(String::new());
            }
        }

        let index_str = (attempt.prompt_index + 1).to_string();
        let selected_str = selected.to_string();
        let mut record: Vec<&str> = vec![
            ctx.word.as_str(),
            ctx.definition.as_str(),
            ctx.pos.as_deref().unwrap_or(""),
            synonyms.as_str(),
            index_str.as_str(),
            attempt.prompt_label,
            used_def.as_str(),
            attempt.outcome.as_str(),
            attempt.cleaned.as_str(),
            accurate.as_str(),
            ease.as_str(),
            rank.as_str(),
            easiest.as_str(),
        ];
        for cell in &metric_cells {
            record.push(cell.as_str());
        }
        record.push(selected_str.as_str());
        record.push("");
        record.push("");
        record.push(raw.as_str());
        writer.write_record(&record)?;
        rows += 1;
    }

    Ok(rows)
}

#[derive(Default)]
struct PromptStats {
    label: &'static str,
    attempts: usize,
    accepted: usize,
    rejected: usize,
    duplicate: usize,
    failed: usize,
    scored: u32,
    sum_accurate: f64,
    sum_ease: f64,
    easiest: usize,
    selected: usize,
}

fn print_summary(stats: &BTreeMap<usize, PromptStats>) {
    println!(
        "\n{:<3} {:<22} {:>5} {:>4} {:>4} {:>4} {:>4} {:>8} {:>8} {:>7} {:>8}",
        "#",
        "prompt",
        "tries",
        "acc",
        "rej",
        "dup",
        "fail",
        "accuracy",
        "ease",
        "easiest",
        "selected"
    );
    for (index, s) in stats {
        let mean = |sum: f64| {
            if s.scored == 0 {
                "n/a".to_string()
            } else {
                format!("{:.3}", sum / f64::from(s.scored))
            }
        };
        println!(
            "{:<3} {:<22} {:>5} {:>4} {:>4} {:>4} {:>4} {:>8} {:>8} {:>7} {:>8}",
            index + 1,
            s.label,
            s.attempts,
            s.accepted,
            s.rejected,
            s.duplicate,
            s.failed,
            mean(s.sum_accurate),
            mean(s.sum_ease),
            s.easiest,
            s.selected
        );
    }
}

fn write_prompts(
    generated: &[(ClueContext, Generation)],
) -> Result<(), Box<dyn std::error::Error>> {
    let Some((_, first)) = generated.first() else {
        return Ok(());
    };
    let mut writer = csv::WriterBuilder::new().from_path(PROMPTS_PATH)?;
    writer.write_record(["prompt_index", "prompt_label", "prompt_text"])?;
    for attempt in &first.attempts {
        writer.write_record([
            &(attempt.prompt_index + 1).to_string(),
            attempt.prompt_label,
            attempt.prompt_text.as_str(),
        ])?;
    }
    writer.flush()?;
    Ok(())
}

async fn generate_all(
    client: &reqwest::Client,
    port: u16,
    qwen_id: &str,
    contexts: &[ClueContext],
) -> Vec<(ClueContext, Generation)> {
    let mut generated = Vec::new();
    let mut progress = Progress::new(contexts.len());
    for ctx in contexts {
        let generation = collect_candidates(client, port, qwen_id, ctx).await;
        println!(
            "{} generated {} candidates for '{}' from {} prompts",
            progress.step(),
            generation.candidates.len(),
            ctx.word,
            generation.attempts.len()
        );
        generated.push((ctx.clone(), generation));
    }
    generated
}

async fn unload_model(client: &reqwest::Client, port: u16, model_id: &str) {
    let url = format!("http://127.0.0.1:{port}/models/unload");
    match client
        .post(&url)
        .json(&serde_json::json!({ "model": model_id }))
        .send()
        .await
    {
        Ok(resp) if resp.status().is_success() => println!("Unloaded '{model_id}'"),
        Ok(resp) => eprintln!("Unload '{model_id}' returned {}", resp.status()),
        Err(e) => eprintln!("Unload '{model_id}' failed: {e}"),
    }
}

async fn sample_random_words(
    pool: &sqlx::PgPool,
    exclude: &[&str],
    limit: i32,
) -> Result<Vec<String>, sqlx::Error> {
    let exclude: Vec<String> = exclude.iter().map(ToString::to_string).collect();
    let rows = sqlx::query_file!(
        "queries/words/sample_random_words.sql",
        &[3_i32, 4, 5],
        MIN_POPULARITY,
        &exclude,
        i64::from(limit)
    )
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().map(|r| r.word).collect())
}

struct Judged<'a> {
    candidate: &'a Candidate,
    scores: Scores,
    raw: String,
}
