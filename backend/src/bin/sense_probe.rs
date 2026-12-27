#[allow(dead_code)]
mod mini_crossword;

use mindgames::config;
use mindgames::dictionary;
use mini_crossword::candidates::ClueContext;
use mini_crossword::llm::{self, LlmGuard};
use mini_crossword::senses::{self, DEFAULT_DELTA};
use std::path::Path;

const DEFAULT_PORT: u16 = 8081;
const USAGE: &str = "usage: sense_probe [--port PORT] [--delta DELTA] WORD...";

struct Args {
    port: u16,
    delta: f64,
    words: Vec<String>,
}

fn parse_args() -> Result<Args, Box<dyn std::error::Error>> {
    let mut port = DEFAULT_PORT;
    let mut delta = DEFAULT_DELTA;
    let mut words = Vec::new();
    let mut args = std::env::args().skip(1);

    while let Some(arg) = args.next() {
        if arg == "--help" || arg == "-h" {
            println!("{USAGE}");
            std::process::exit(0);
        }

        if arg == "--port" {
            let value = args.next().ok_or("--port requires a value")?;
            port = value
                .parse()
                .map_err(|_| format!("invalid port: {value}"))?;
        } else if let Some(value) = arg.strip_prefix("--port=") {
            port = value
                .parse()
                .map_err(|_| format!("invalid port: {value}"))?;
        } else if arg == "--delta" {
            let value = args.next().ok_or("--delta requires a value")?;
            delta = value
                .parse()
                .map_err(|_| format!("invalid delta: {value}"))?;
        } else if let Some(value) = arg.strip_prefix("--delta=") {
            delta = value
                .parse()
                .map_err(|_| format!("invalid delta: {value}"))?;
        } else if arg.starts_with('-') {
            return Err(format!("unknown flag: {arg}").into());
        } else {
            words.push(arg.to_lowercase());
        }
    }

    if words.is_empty() {
        return Err(USAGE.into());
    }
    if !delta.is_finite() || delta < 0.0 {
        return Err(format!("invalid delta: {delta}").into());
    }

    Ok(Args { port, delta, words })
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args = parse_args()?;
    let sense_map = dictionary::collect_senses(Path::new(config::WORDNET_DIR))?;

    let model_id = Path::new(config::DECISION_MODEL)
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or("DECISION_MODEL has no file stem")?
        .to_string();

    let bin_path = llm::llama_bin_path();
    let model_path = llm::models_dir().join(config::DECISION_MODEL);
    if !bin_path.exists() {
        return Err(format!("llama-server not found: {}", bin_path.display()).into());
    }
    if !model_path.exists() {
        return Err(format!("decision model not found: {}", model_path.display()).into());
    }

    eprintln!(
        "starting router on port {} with {}",
        args.port,
        model_path.display()
    );
    let guard: LlmGuard = LlmGuard::new(
        bin_path.to_str().ok_or("llama binary path is not UTF-8")?,
        model_path
            .to_str()
            .ok_or("decision model path is not UTF-8")?,
        args.port,
    )
    .await?;
    let client = llm::http_client();

    for word in &args.words {
        let Some(word_senses) = sense_map.get(word) else {
            println!("word '{word}': not in dictionary");
            continue;
        };

        let ranked =
            match senses::rank_senses(&client, args.port, &model_id, word, word_senses).await {
                Ok(ranked) => ranked,
                Err(e) => {
                    println!("word '{word}': ranking failed: {e}");
                    continue;
                }
            };
        let top = senses::top_senses(&ranked, args.delta);

        println!(
            "word '{word}' ({} senses, {} compared) delta={:.3}",
            word_senses.len(),
            ranked.len(),
            args.delta
        );
        for ranked_sense in &ranked {
            let sense = &word_senses[ranked_sense.index];
            let marker = if top.iter().any(|t| t.index == ranked_sense.index) {
                " <-- passed to generation"
            } else {
                ""
            };
            println!(
                "    {} [{}] {} | p={:.3}{marker}",
                ranked_sense.index, sense.pos, sense.definition, ranked_sense.probability
            );
        }
        for ranked_sense in &top {
            let sense = &word_senses[ranked_sense.index];
            let ctx = ClueContext::with_synonyms(
                word,
                &sense.definition,
                Some(sense.pos.to_string()),
                &sense.members,
            );
            println!(
                "  context sense {} | pos={} | definition='{}' | synonyms={}",
                ranked_sense.index,
                ctx.pos.as_deref().unwrap_or("?"),
                ctx.definition(),
                ctx.synonyms.join(", ")
            );
        }
    }

    guard.shutdown().await;
    Ok(())
}
