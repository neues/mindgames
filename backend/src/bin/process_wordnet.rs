//! CSV dump utility over a WordNet-format dictionary directory (OEWN or
//! Princeton WNDB). Joins dictionary lemmas with SCOWL tier lists for
//! popularity and proper-noun classification, and writes one row per word:
//! word, definition, `is_proper_noun`, popularity.
//!
//! Sense selection: first non-empty definition in curated declaration order
//! within a part of speech; parts of speech ordered noun, verb, adjective,
//! adverb. Definitions are stored verbatim — answer-word leakage in generated
//! hints is checked downstream by `is_basic_valid`.
//!
//! Usage: `process_wordnet` <`wordnet_data_dir`> <output.csv>
use mindgames::dictionary;
use std::env;
use std::path::Path;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = env::args().collect();

    if args.len() != 3 {
        eprintln!("usage: process_wordnet <wordnet_data_dir> <output.csv>");
        std::process::exit(1);
    }

    let wordnet_dir = &args[1];
    let output_csv = &args[2];

    println!("Building SCOWL allowlist...");
    println!("Parsing WordNet data files...");
    let entries = dictionary::collect(Path::new(wordnet_dir))?;

    println!("Writing output CSV...");
    let mut wtr = csv::Writer::from_path(output_csv)?;
    wtr.write_record(["word", "definition", "is_proper_noun", "popularity"])?;

    for entry in &entries {
        wtr.write_record([
            entry.word.as_str(),
            entry.definition.as_str(),
            &entry.is_proper_noun.to_string(),
            &entry.popularity.to_string(),
        ])?;
    }

    wtr.flush()?;

    println!("wrote {} entries to {}", entries.len(), output_csv);

    Ok(())
}
