/// Clue length bounds and the shared-spelling run length.
const MIN_LEN: usize = 3;
const MAX_LEN: usize = 100;
const SHARED_RUN: usize = 5;

/// Clue length floor.
fn long_enough(text: &str) -> bool {
    text.trim().len() >= MIN_LEN
}

/// Clue length ceiling.
fn short_enough(text: &str) -> bool {
    text.trim().len() <= MAX_LEN
}

/// True when text and word share no substring of `SHARED_RUN` or more characters.
fn no_long_shared_substring(text_lower: &str, word_lower: &str) -> bool {
    longest_common_substring_length(text_lower, word_lower) < SHARED_RUN
}

/// True when the text does not contain the answer word.
fn omits_word(text_lower: &str, word_lower: &str) -> bool {
    !text_lower.contains(word_lower)
}

/// True when the text is not a dictionary-style synonym listing.
fn omits_synonym_marker(text_lower: &str) -> bool {
    !text_lower.contains("synonym")
}

/// single char check for Latin script or acceptable punctuation.
fn is_latin_or_punctuation(c: char) -> bool {
    let code = c as u32;
    if c == '_' {
        return false;
    }
    code <= 0x024F                          // ASCII + Latin-1 Supplement + Latin Extended A/B
        || (0x2000..=0x206F).contains(&code) // General punctuation (em dash, curly quotes, etc.)
        || (0x00A0..=0x00BF).contains(&code) // Latin-1 punctuation/symbols
}

/// Longest run of characters appearing in both strings.
fn longest_common_substring_length(a: &str, b: &str) -> usize {
    let a_chars: Vec<char> = a.chars().collect();
    let b_chars: Vec<char> = b.chars().collect();
    let mut max_len = 0;

    for i in 0..a_chars.len() {
        for j in 0..b_chars.len() {
            let mut len = 0;
            while i + len < a_chars.len()
                && j + len < b_chars.len()
                && a_chars[i + len] == b_chars[j + len]
            {
                len += 1;
            }
            max_len = max_len.max(len);
        }
    }
    max_len
}

/// True when a synonym contains the answer or is a near-spelling of it.
/// `max_similarity` defaults to 0.59 when `None`.
fn reveals_word(synonym: &str, word: &str, max_similarity: Option<f64>) -> bool {
    let s = synonym.to_lowercase();
    let w = word.to_lowercase();
    s.contains(&w) || similarity(&s, &w) >= max_similarity.unwrap_or(0.59)
}

/// Normalised similarity in 0..1, scaled by the longer string.
fn similarity(a: &str, b: &str) -> f64 {
    let longest = a.chars().count().max(b.chars().count());
    if longest == 0 {
        return 1.0;
    }
    match (u32::try_from(levenshtein(a, b)), u32::try_from(longest)) {
        (Ok(distance), Ok(longest)) => 1.0 - f64::from(distance) / f64::from(longest),
        _ => 0.0,
    }
}

/// Edit distance between two strings.
fn levenshtein(a: &str, b: &str) -> usize {
    let a: Vec<char> = a.chars().collect();
    let b: Vec<char> = b.chars().collect();
    let mut prev: Vec<usize> = (0..=b.len()).collect();
    let mut cur = vec![0_usize; b.len() + 1];
    for i in 1..=a.len() {
        cur[0] = i;
        for j in 1..=b.len() {
            let cost = usize::from(a[i - 1] != b[j - 1]);
            cur[j] = (prev[j] + 1).min(cur[j - 1] + 1).min(prev[j - 1] + cost);
        }
        std::mem::swap(&mut prev, &mut cur);
    }
    prev[b.len()]
}

/// Drops a trailing `WordNet` adjective marker such as `sundry(a)`.
fn strip_marker(s: &str) -> String {
    match s.find('(') {
        Some(i) => s[..i].trim().to_string(),
        None => s.to_string(),
    }
}

/// Synset members safe to show: markers stripped, underscore forms discarded,
/// and anything revealing the answer removed.
pub(crate) fn prune_synonyms(word: &str, synonyms: &[String]) -> Vec<String> {
    let word_lower = word.to_lowercase();
    synonyms
        .iter()
        .map(|s| strip_marker(s))
        .filter(|s| !s.contains('_'))
        .filter(|s| !reveals_word(s, &word_lower, None))
        .filter(|s| no_long_shared_substring(&s.to_lowercase(), &word_lower))
        .collect()
}

/// Why a clue failed validation, carrying the offending detail where one exists.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum Failure {
    TooShort,
    TooLong,
    ContainsWord,
    SynonymListing,
    SharedSubstring(Vec<String>),
    NonLatin(Vec<char>),
}

impl Failure {
    /// Instruction appended to the prompt on a retry after this failure.
    pub(crate) fn instruction(&self, word: &str) -> String {
        match self {
            Self::TooShort => format!(
                "Write a full clue of at least {MIN_LEN} characters so that it can be guessed easily."
            ),
            Self::TooLong => "Be concise.".to_string(),
            Self::ContainsWord => format!(
                "DO NOT INCLUDE THE WORD {word} or any word containing it, including inflections."
            ),
            Self::SynonymListing => {
                "Write a clue, not a definition with a list of synonyms. Integrate synonyms into clue.".to_string()
            }
            Self::SharedSubstring(tokens) => {
                format!("Do not use these words: {}.", tokens.join(", "))
            }
            Self::NonLatin(chars) => format!(
                "Use only plain English letters and punctuation. Remove these characters: {}",
                chars.iter().collect::<String>()
            ),
        }
    }
}

/// Clue tokens sharing a run of `SHARED_RUN` or more characters with the answer.
fn shared_substring_tokens(hint_lower: &str, word_lower: &str) -> Vec<String> {
    let mut tokens: Vec<String> = hint_lower
        .split(|c: char| !c.is_alphabetic())
        .filter(|t| !t.is_empty() && longest_common_substring_length(t, word_lower) >= SHARED_RUN)
        .map(ToString::to_string)
        .collect();
    tokens.sort();
    tokens.dedup();
    tokens
}

/// First failing check, in the same order as the clue validator.
pub(crate) fn validation_failure(hint: &str, word: &str) -> Option<Failure> {
    let hint_lower = hint.to_lowercase();
    let word_lower = word.to_lowercase();

    if !long_enough(hint) {
        return Some(Failure::TooShort);
    }
    if !short_enough(hint) {
        return Some(Failure::TooLong);
    }
    if !omits_word(&hint_lower, &word_lower) {
        return Some(Failure::ContainsWord);
    }
    if !omits_synonym_marker(&hint_lower) {
        return Some(Failure::SynonymListing);
    }
    if !no_long_shared_substring(&hint_lower, &word_lower) {
        return Some(Failure::SharedSubstring(shared_substring_tokens(
            &hint_lower,
            &word_lower,
        )));
    }
    let foreign: Vec<char> = hint
        .chars()
        .filter(|c| !is_latin_or_punctuation(*c))
        .collect();
    if !foreign.is_empty() {
        return Some(Failure::NonLatin(foreign));
    }
    None
}
