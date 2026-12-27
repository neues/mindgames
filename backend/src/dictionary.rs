//! Dictionary extraction: WordNet-format lemmas joined with SCOWL tier lists
//! for popularity and proper-noun classification.

use std::collections::{HashMap, HashSet};
use std::fs::File;
use std::io::{BufRead, BufReader};
use std::path::Path;
use wordnet_db::{LoadMode, WordNet};
use wordnet_types::{Pos, SynsetId, SynsetType};

const SCOWL_DIR: &str = "/usr/share/dict/scowl";
const INDEX_SENSE: &str = "index.sense";

fn build_scowl_paths() -> Vec<(String, i32, bool)> {
    let mut paths = Vec::new();

    // Common words: (path, tier, is_proper)
    for tier in &[10, 20, 35, 40, 50, 55, 60] {
        paths.push((format!("{SCOWL_DIR}/english-words.{tier}"), *tier, false));
        paths.push((format!("{SCOWL_DIR}/american-words.{tier}"), *tier, false));
    }

    // Proper names
    for tier in &[35, 40, 50, 60] {
        paths.push((
            format!("{SCOWL_DIR}/english-proper-names.{tier}"),
            *tier,
            true,
        ));
    }
    paths.push((format!("{SCOWL_DIR}/american-proper-names.50"), 50, true));

    paths
}

fn build_allowlist() -> (HashMap<String, i32>, HashMap<String, i32>) {
    let mut common: HashMap<String, i32> = HashMap::new();
    let mut proper: HashMap<String, i32> = HashMap::new();

    for (path_str, tier, is_proper) in build_scowl_paths() {
        let path = Path::new(&path_str);
        if !path.exists() {
            continue;
        }

        let Ok(file) = File::open(path) else { continue };
        let reader = BufReader::new(file);

        for line in reader.lines().map_while(Result::ok) {
            let w = line.trim().to_lowercase();
            if w.is_empty() {
                continue;
            }

            if is_proper {
                proper
                    .entry(w)
                    .and_modify(|e| {
                        if tier < *e {
                            *e = tier;
                        }
                    })
                    .or_insert(tier);
            } else {
                common
                    .entry(w)
                    .and_modify(|e| {
                        if tier < *e {
                            *e = tier;
                        }
                    })
                    .or_insert(tier);
            }
        }
    }

    (common, proper)
}

fn get_popularity(word: &str, common: &HashMap<String, i32>, proper: &HashMap<String, i32>) -> i32 {
    let mut min_tier = 100;

    if let Some(&tier) = common.get(word) {
        min_tier = min_tier.min(tier);
    }
    if let Some(&tier) = proper.get(word) {
        min_tier = min_tier.min(tier);
    }

    if min_tier == 100 {
        return 0;
    }

    100 - min_tier
}

fn extract_definition(gloss: &str) -> String {
    gloss
        .split('"')
        .next()
        .unwrap_or("")
        .trim()
        .trim_end_matches(';')
        .trim()
        .to_string()
}

/// Data-file bucket order: noun, verb, adjective, adverb.
fn pos_bucket(pos: Pos) -> u8 {
    match pos {
        Pos::Noun => 0,
        Pos::Verb => 1,
        Pos::Adj => 2,
        Pos::Adv => 3,
    }
}

/// Drops a trailing `WordNet` adjective marker such as `prior(a)`.
#[must_use]
pub fn strip_marker(lemma: &str) -> &str {
    match lemma.find('(') {
        Some(i) => lemma[..i].trim(),
        None => lemma,
    }
}

/// `WordNet` sense-key `ss_type` digit to data-file POS marker.
fn ss_type_to_pos(ss_type: &str) -> Option<char> {
    match ss_type {
        "1" => Some('n'),
        "2" => Some('v'),
        "3" => Some('a'),
        "4" => Some('r'),
        "5" => Some('s'),
        _ => None,
    }
}

/// `ss_type` marker character, including adjective satellites (`s`).
fn ss_type_char(t: SynsetType) -> char {
    match t {
        SynsetType::Noun => 'n',
        SynsetType::Verb => 'v',
        SynsetType::Adj => 'a',
        SynsetType::AdjSatellite => 's',
        SynsetType::Adv => 'r',
    }
}

/// Maps (word, `synset_offset`, pos) to the sense key from `index.sense`.
fn parse_sense_keys(path: &Path) -> HashMap<(String, String, char), String> {
    let mut keys = HashMap::new();

    let Ok(file) = File::open(path) else {
        eprintln!(
            "warning: {} not found; sense keys will be absent",
            path.display()
        );
        return keys;
    };

    for line in BufReader::new(file).lines().map_while(Result::ok) {
        let tokens: Vec<&str> = line.split_whitespace().collect();
        if tokens.len() != 4 {
            continue;
        }
        let mut key_parts = tokens[0].split('%');
        let (Some(word), Some(rest)) = (key_parts.next(), key_parts.next()) else {
            continue;
        };
        let Some(pos) = rest.split(':').next().and_then(ss_type_to_pos) else {
            continue;
        };
        keys.insert(
            (word.to_lowercase(), tokens[1].to_string(), pos),
            tokens[0].to_string(),
        );
    }

    keys
}

/// One sense for a word, with its synset metadata
pub struct Sense {
    pub word: String,
    pub definition: String,
    pub bucket: u8,
    pub index_rank: usize,
    pub synset: SynsetId,
    pub pos: char,
    pub members: Vec<String>,
}

/// Collect senses. `index_rank` is the synset's position in the
/// lemma's `index.*` line, which is OEWN's curated declaration order within a
/// part of speech. Synsets are visited in data-file encounter order (POS
/// bucket, then byte offset).
fn parse_wordnet(wn: &WordNet) -> Vec<Sense> {
    let mut synsets: Vec<_> = wn.iter_synsets().collect();
    synsets.sort_by_key(|s| (pos_bucket(s.id.pos), s.id.offset));

    let mut results = Vec::new();

    for syn in synsets {
        let definition = extract_definition(syn.gloss.raw);
        if definition.is_empty() {
            continue;
        }

        let members: Vec<String> = syn.words.iter().map(|l| l.text.to_string()).collect();

        for lemma in &syn.words {
            let raw_word = strip_marker(lemma.text);

            if raw_word.contains('_') {
                continue;
            }

            if raw_word.len() > 1 && raw_word.chars().all(char::is_uppercase) {
                continue;
            }

            let word = raw_word.to_lowercase();

            if !word.chars().all(char::is_alphabetic) {
                continue;
            }

            let index_rank = wn
                .synsets_for_lemma(syn.id.pos, &word)
                .iter()
                .position(|sid| sid.offset == syn.id.offset)
                .unwrap_or(usize::MAX);

            results.push(Sense {
                word,
                definition: definition.clone(),
                bucket: pos_bucket(syn.id.pos),
                index_rank,
                synset: syn.id,
                pos: ss_type_char(syn.synset_type),
                members: members.clone(),
            });
        }
    }

    results
}

/// A selected dictionary entry for one word.
#[derive(Debug, Clone)]
pub struct WordEntry {
    pub word: String,
    pub definition: String,
    pub pos: char,
    pub sense_key: Option<String>,
    pub synonyms: Vec<String>,
    pub is_proper_noun: bool,
    pub popularity: i32,
}

/// All senses per allowlisted word, in selection order
/// (POS bucket, then curated declaration order within a part of speech).
///
/// # Errors
/// Returns an error if no SCOWL word lists are found, or if the `WordNet`
/// directory cannot be loaded.
pub fn collect_senses(
    wordnet_dir: &Path,
) -> Result<HashMap<String, Vec<Sense>>, Box<dyn std::error::Error>> {
    let (common_words, proper_words) = build_allowlist();
    let allowlist: HashSet<String> = common_words
        .keys()
        .chain(proper_words.keys())
        .cloned()
        .collect();

    if allowlist.is_empty() {
        return Err(format!("no SCOWL word lists found under {SCOWL_DIR}").into());
    }

    let wn = WordNet::load_with_mode(wordnet_dir, LoadMode::Owned)?;
    let mut senses: HashMap<String, Vec<Sense>> = HashMap::new();
    for sense in parse_wordnet(&wn) {
        if !allowlist.contains(&sense.word) {
            continue;
        }
        senses.entry(sense.word.clone()).or_default().push(sense);
    }

    // TODO use OEWN orders if they ever order senses properly
    // declaration order within a part of speech; noun, verb,
    // adjective, adverb across parts of speech.
    for senses in senses.values_mut() {
        senses.sort_by_key(|s| (s.bucket, s.index_rank));
    }

    Ok(senses)
}

/// Extracts one entry per allowlisted word from a WordNet-format directory.
/// Sense selection: first non-empty definition in curated declaration order
/// within a part of speech; parts of speech ordered noun, verb, adjective,
/// adverb. Entries are sorted by word.
///
/// # Errors
/// Returns an error if the dictionary directory cannot be loaded.
pub fn collect(wordnet_dir: &Path) -> Result<Vec<WordEntry>, Box<dyn std::error::Error>> {
    let (common_words, proper_words) = build_allowlist();
    let senses = collect_senses(wordnet_dir)?;
    let sense_keys = parse_sense_keys(&wordnet_dir.join(INDEX_SENSE));

    let mut entries: Vec<WordEntry> = Vec::new();
    for (word, senses) in &senses {
        let Some(first) = senses.first() else {
            continue;
        };
        let synonyms: Vec<String> = first
            .members
            .iter()
            .filter(|m| m.to_lowercase() != *word)
            .cloned()
            .collect();
        let sense_key = sense_keys
            .get(&(
                word.clone(),
                format!("{:08}", first.synset.offset),
                first.pos,
            ))
            .cloned();
        entries.push(WordEntry {
            word: word.clone(),
            definition: first.definition.clone(),
            pos: first.pos,
            sense_key,
            synonyms,
            is_proper_noun: proper_words.contains_key(word) && !common_words.contains_key(word),
            popularity: get_popularity(word, &common_words, &proper_words),
        });
    }

    entries.sort_by(|a, b| a.word.cmp(&b.word));
    Ok(entries)
}
