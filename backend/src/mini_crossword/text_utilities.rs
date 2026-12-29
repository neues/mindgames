use mindgames::dictionary::strip_marker;

/// Clue length bounds and the shared-spelling run length.
const MIN_LEN: usize = 3;
const MAX_LEN: usize = 110;
const SHARED_RUN: usize = 4;
/// longer suffixes to strip from clue tokens before the edit-distance check
const CLUE_SUFFIXES: [&str; 2] = ["ing", "ful"];

/// Text that must not appear in a clue, matched case-insensitively.
const FORBIDDEN_TEXT: [&str; 5] = ["a word", "the word", "a noun", "a verb", "an adjective"];
/// Text banned in clues for specific answers, matched case-insensitively.
const FORBIDDEN_TEXT_MAP: [(&str, &[&str]); 28] = [
    ("zero", &["0"]),
    ("one", &["1"]),
    ("two", &["2"]),
    ("three", &["3"]),
    ("four", &["4"]),
    ("five", &["5"]),
    ("six", &["6"]),
    ("seven", &["7"]),
    ("eight", &["8"]),
    ("nine", &["9"]),
    ("ten", &["10"]),
    ("eleven", &["11"]),
    ("twelve", &["12"]),
    ("thirteen", &["13"]),
    ("fourteen", &["14"]),
    ("fifteen", &["15"]),
    ("sixteen", &["16"]),
    ("seventeen", &["17"]),
    ("eighteen", &["18"]),
    ("nineteen", &["19"]),
    ("twenty", &["20"]),
    ("thirty", &["30"]),
    ("forty", &["40"]),
    ("fifty", &["50"]),
    ("sixty", &["60"]),
    ("seventy", &["70"]),
    ("eighty", &["80"]),
    ("ninety", &["90"]),
];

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

/// True when the text doesn't contain "synonym"
fn omits_synonym_marker(text_lower: &str) -> bool {
    !text_lower.contains("synonym")
}

/// single char check for Latin script, Greek letters, or acceptable punctuation.
fn is_latin_or_punctuation(c: char) -> bool {
    let code = c as u32;
    if c == '_' {
        return false;
    }
    code <= 0x024F                          // ASCII + Latin-1 Supplement + Latin Extended A/B
        || (0x0391..=0x03A9).contains(&code) // Greek capital letters
        || (0x03B1..=0x03C9).contains(&code) // Greek small letters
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

/// True when a synonym contains the answer or is within `max_edits` edits of it.
fn reveals_word(synonym: &str, word: &str, max_edits: usize) -> bool {
    let s = synonym.to_lowercase();
    let w = word.to_lowercase();
    s.contains(&w) || levenshtein(&s, &w) <= max_edits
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

/// Synset members safe to show: markers stripped, underscore forms discarded,
/// and anything revealing the answer removed.
pub(crate) fn prune_synonyms(word: &str, synonyms: &[String]) -> Vec<String> {
    let word_lower = word.to_lowercase();
    let max_edits = if word_lower.chars().count() <= 3 {
        2
    } else {
        3
    };
    synonyms
        .iter()
        .map(|s| strip_marker(s).to_string())
        .filter(|s| !s.contains('_'))
        .filter(|s| !reveals_word(s, &word_lower, max_edits))
        .filter(|s| no_long_shared_substring(&s.to_lowercase(), &word_lower))
        .collect()
}

/// Why a clue failed validation, carrying the offending detail where one exists.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum Failure {
    TooShort,
    TooLong,
    ContainsWord(Vec<String>),
    SynonymListing,
    ForbiddenText(Vec<String>),
    SharedSubstring(Vec<String>),
    NearSpelling(Vec<String>),
    NonLatin(Vec<char>),
}

impl Failure {
    /// Instruction appended to the prompt on a retry after this failure.
    pub(crate) fn instruction(&self, word: &str) -> String {
        match self {
            Self::TooShort => format!(
                "Write a full clue of at least {MIN_LEN} characters so that it can be guessed easily."
            ),
            Self::TooLong => "Be concise while providing enough context.".to_string(),
            Self::ContainsWord(tokens) => {
                let mut banned = vec![word.to_string()];
                banned.extend(tokens.iter().filter(|t| !t.eq_ignore_ascii_case(word)).cloned());
                format!(
                    "Hint at it without revealing the word. Spoiling the answer in the clue is forbidden. \
                     Do not use these words: {}.",
                    banned.join(", ")
                )
            }
            Self::SynonymListing => {
                "Write a clue, not a definition with a list of synonyms. Integrate synonyms into clue.".to_string()
            }
            Self::ForbiddenText(items) => format!(
                "Only return a clue. \
                 Do not use this text: {}.",
                items.join(", ")
            ),
            Self::SharedSubstring(tokens) => {
                format!("Form the hint without giving away the answer. \
				Spoiling the answer in the clue is forbidden. \
				Craft a hint that does not use these words: {}.", tokens.join(", "))
            }
            Self::NearSpelling(tokens) => format!(
                "Describe it indirectly: its function, its category, \
                 or a concrete example. Spoiling the answer in the clue is forbidden. \
                 These words are too close in spelling to {word}. Do not use them: {}.",
                tokens.join(", ")
            ),
            Self::NonLatin(chars) => format!(
                "Use only plain English letters and punctuation. Do not include these characters: {}",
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

/// Forbidden global text and answer-specific banned text present in the clue.
fn forbidden_text_present(text_lower: &str, word_lower: &str) -> Vec<String> {
    let mut items = Vec::new();

    for &text in &FORBIDDEN_TEXT {
        if text_lower.contains(text) {
            items.push(text.to_string());
        }
    }

    if let Some(entry) = FORBIDDEN_TEXT_MAP
        .iter()
        .find(|entry| entry.0 == word_lower)
    {
        for &text in entry.1 {
            if text_lower.contains(text) {
                items.push(text.to_string());
            }
        }
    }

    items.sort();
    items.dedup();
    items
}

/// Clue tokens containing the answer word.
fn containing_tokens(hint_lower: &str, word_lower: &str) -> Vec<String> {
    let mut tokens: Vec<String> = hint_lower
        .split(|c: char| !c.is_alphabetic())
        .filter(|t| !t.is_empty() && t.contains(word_lower))
        .map(ToString::to_string)
        .collect();
    tokens.sort();
    tokens.dedup();
    tokens
}

/// Edit-distance bound for clue tokens: 1 for answers of 3 or 4 letters, 2 otherwise.
fn max_token_edits(word_lower: &str) -> usize {
    if word_lower.chars().count() <= 4 {
        1
    } else {
        2
    }
}

/// Token with a trailing suffix removed, when the stem is 3+ characters.
fn stem(token: &str) -> Option<&str> {
    CLUE_SUFFIXES.iter().find_map(|s| {
        let bare = token.strip_suffix(s)?;
        (bare.chars().count() >= 3).then_some(bare)
    })
}

/// True when the token or its stem is within `bound` edits of the answer.
fn near_spelling(token: &str, word_lower: &str, bound: usize) -> bool {
    levenshtein(token, word_lower) <= bound
        || stem(token).is_some_and(|s| levenshtein(s, word_lower) <= bound)
}

/// Clue tokens within the edit-distance bound of the answer, whole or stemmed.
fn near_spelling_tokens(hint_lower: &str, word_lower: &str) -> Vec<String> {
    let bound = max_token_edits(word_lower);
    let mut tokens: Vec<String> = hint_lower
        .split(|c: char| !c.is_alphabetic())
        .filter(|t| !t.is_empty() && near_spelling(t, word_lower, bound))
        .map(ToString::to_string)
        .collect();
    tokens.sort();
    tokens.dedup();
    tokens
}

/// True when no clue token is within the edit-distance bound of the answer.
fn no_near_spelling(text_lower: &str, word_lower: &str) -> bool {
    near_spelling_tokens(text_lower, word_lower).is_empty()
}

/// All failing checks, in validator order. Empty when clue is valid
pub(crate) fn validation_failures(hint: &str, word: &str) -> Vec<Failure> {
    let hint_lower = hint.to_lowercase();
    let word_lower = word.to_lowercase();
    let mut failures = Vec::new();

    if !long_enough(hint) {
        failures.push(Failure::TooShort);
    }
    if !short_enough(hint) {
        failures.push(Failure::TooLong);
    }
    if !omits_word(&hint_lower, &word_lower) {
        failures.push(Failure::ContainsWord(containing_tokens(
            &hint_lower,
            &word_lower,
        )));
    }
    if !omits_synonym_marker(&hint_lower) {
        failures.push(Failure::SynonymListing);
    }
    let forbidden = forbidden_text_present(&hint_lower, &word_lower);
    if !forbidden.is_empty() {
        failures.push(Failure::ForbiddenText(forbidden));
    }
    if !no_long_shared_substring(&hint_lower, &word_lower) {
        failures.push(Failure::SharedSubstring(shared_substring_tokens(
            &hint_lower,
            &word_lower,
        )));
    }
    if !no_near_spelling(&hint_lower, &word_lower) {
        failures.push(Failure::NearSpelling(near_spelling_tokens(
            &hint_lower,
            &word_lower,
        )));
    }
    let foreign: Vec<char> = hint
        .chars()
        .filter(|c| !is_latin_or_punctuation(*c))
        .collect();
    if !foreign.is_empty() {
        failures.push(Failure::NonLatin(foreign));
    }

    failures
}

#[cfg(test)]
mod failure_instruction_tests {
    use super::*;

    fn owned(items: &[&str]) -> Vec<String> {
        items.iter().map(|s| (*s).to_string()).collect()
    }

    fn payload(failure: &Failure) -> Vec<String> {
        match failure {
            Failure::ContainsWord(tokens)
            | Failure::SharedSubstring(tokens)
            | Failure::NearSpelling(tokens)
            | Failure::ForbiddenText(tokens) => tokens.clone(),
            Failure::NonLatin(chars) => chars.iter().map(ToString::to_string).collect(),
            Failure::TooShort | Failure::TooLong | Failure::SynonymListing => Vec::new(),
        }
    }

    #[test]
    fn contains_word_instruction_carries_word_and_all_tokens() {
        let tokens = owned(&["alpha", "beta", "gamma"]);
        let text = Failure::ContainsWord(tokens.clone()).instruction("bake");
        assert!(text.contains("bake"), "{text}");
        assert!(text.contains(&tokens.join(", ")), "{text}");
        for token in &tokens {
            assert!(text.contains(token.as_str()), "{token} missing from {text}");
        }
    }

    #[test]
    fn shared_substring_instruction_carries_all_tokens() {
        let tokens = owned(&["alpha", "beta", "gamma"]);
        let text = Failure::SharedSubstring(tokens.clone()).instruction("bake");
        assert!(text.contains(&tokens.join(", ")), "{text}");
        for token in &tokens {
            assert!(text.contains(token.as_str()), "{token} missing from {text}");
        }
    }

    #[test]
    fn near_spelling_instruction_carries_word_and_all_tokens() {
        let tokens = owned(&["alpha", "beta", "gamma"]);
        let text = Failure::NearSpelling(tokens.clone()).instruction("bake");
        assert!(text.contains("bake"), "{text}");
        assert!(text.contains(&tokens.join(", ")), "{text}");
        for token in &tokens {
            assert!(text.contains(token.as_str()), "{token} missing from {text}");
        }
    }

    #[test]
    fn non_latin_instruction_carries_every_character() {
        let chars = vec!['Ω', 'Ψ', 'Ж'];
        let text = Failure::NonLatin(chars.clone()).instruction("bake");
        for c in &chars {
            assert!(text.contains(*c), "{c} missing from {text}");
        }
    }

    #[test]
    fn too_short_instruction_states_the_length_floor() {
        let text = Failure::TooShort.instruction("bake");
        assert!(text.contains(&MIN_LEN.to_string()), "{text}");
    }

    #[test]
    fn payload_free_variants_still_produce_instructions() {
        assert_ne!(Failure::TooLong.instruction("bake"), "");
        assert_ne!(Failure::SynonymListing.instruction("bake"), "");
    }

    #[test]
    fn stem_requires_three_characters() {
        assert_eq!(stem("baking"), Some("bak"));
        assert_eq!(stem("truthful"), Some("truth"));
        assert_eq!(stem("wing"), None);
        assert_eq!(stem("ing"), None);
        assert_eq!(stem("bake"), None);
    }

    #[test]
    fn numeric_banned_text_is_answer_specific() {
        assert_eq!(
            validation_failures("the number 9", "nine"),
            vec![Failure::ForbiddenText(vec!["9".to_string()])]
        );
        assert_eq!(
            validation_failures("the number that is one more than eight", "nine"),
            [] as [Failure; 0]
        );
    }

    #[test]
    fn validation_failure_payloads_reach_their_instructions() {
        let cases: Vec<(&str, String, Failure)> = vec![
            ("anime", "ab".to_string(), Failure::TooShort),
            ("anime", "a".repeat(MAX_LEN + 1), Failure::TooLong),
            (
                "weigh",
                "To weigh something is to determine its weight".to_string(),
                Failure::ContainsWord(owned(&["weigh", "weight"])),
            ),
            (
                "feat",
                "a notable achievement; synonym: effort".to_string(),
                Failure::SynonymListing,
            ),
            (
                "newsy",
                "A newspaper full of news".to_string(),
                Failure::SharedSubstring(owned(&["news", "newspaper"])),
            ),
            (
                "anime",
                "A Japanese animated series or movie".to_string(),
                Failure::SharedSubstring(owned(&["animated"])),
            ),
            (
                "bake",
                "to prepare food by baking".to_string(),
                Failure::NearSpelling(owned(&["baking"])),
            ),
            (
                "truly",
                "truthful".to_string(),
                Failure::NearSpelling(owned(&["truthful"])),
            ),
            (
                "toed",
                "having a toe or toes of a specified kind".to_string(),
                Failure::NearSpelling(owned(&["toe", "toes"])),
            ),
            (
                "bake",
                "cook food ЖЩ until done".to_string(),
                Failure::NonLatin(vec!['Ж', 'Щ']),
            ),
        ];

        for (word, hint, expected) in cases {
            let failures = validation_failures(&hint, word);
            assert!(
                failures.contains(&expected),
                "{word:?} / {hint:?}: expected {expected:?}, got {failures:?}"
            );

            for failure in &failures {
                let items = payload(failure);
                let text = failure.instruction(word);
                if matches!(
                    failure,
                    Failure::ContainsWord(_)
                        | Failure::SharedSubstring(_)
                        | Failure::NearSpelling(_)
                        | Failure::ForbiddenText(_)
                        | Failure::NonLatin(_)
                ) {
                    assert!(!items.is_empty(), "empty payload for {failure:?}");
                }
                for item in &items {
                    assert!(text.contains(item.as_str()), "{item} missing from {text}");
                }
            }
        }
    }

    #[test]
    fn clean_clue_has_no_failure() {
        assert_eq!(
            validation_failures("heat bread in an oven", "bake"),
            [] as [Failure; 0]
        );
    }

    #[test]
    fn all_failures_are_collected_in_validator_order() {
        assert_eq!(
            validation_failures("a synonym for baking; Ж", "bake"),
            vec![
                Failure::SynonymListing,
                Failure::NearSpelling(owned(&["baking"])),
                Failure::NonLatin(vec!['Ж']),
            ]
        );
    }
}
