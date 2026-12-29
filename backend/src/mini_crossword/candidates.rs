use crate::mini_crossword::llm::query_llm;
use crate::mini_crossword::text_utilities::{prune_synonyms, validation_failures};
use regex::Regex;
use std::sync::OnceLock;
const RETRY_TEMPERATURES: [f32; 2] = [0.8, 0.9];

#[derive(Debug, Clone)]
pub struct Candidate {
    pub prompt_index: usize,
    pub hint: String,
    pub used_definition: bool,
}

/// Sense information supplied to the clue prompts.
#[derive(Debug, Clone)]
pub struct ClueContext {
    pub word: String,
    pub definitions: Vec<String>,
    pub pos: Option<String>,
    pub synonyms: Vec<String>,
}

impl ClueContext {
    /// Context without part of speech or synonyms.
    pub fn new(word: &str, definition: &str) -> Self {
        Self {
            word: word.to_string(),
            definitions: vec![definition.to_string()],
            pos: None,
            synonyms: Vec::new(),
        }
    }

    /// Context whose synset members are pruned before storage.
    pub fn with_synonyms(
        word: &str,
        definition: &str,
        pos: Option<String>,
        synonyms: &[String],
    ) -> Self {
        Self {
            word: word.to_string(),
            definitions: vec![definition.to_string()],
            pos,
            synonyms: prune_synonyms(word, synonyms),
        }
    }

    /// Context carrying every selected sense definition, in ranked order.
    pub fn with_definitions(
        word: &str,
        definitions: &[String],
        pos: Option<String>,
        synonyms: &[String],
    ) -> Self {
        Self {
            word: word.to_string(),
            definitions: definitions.to_vec(),
            pos,
            synonyms: prune_synonyms(word, synonyms),
        }
    }

    /// Top definitions joined as alternatives, for generation judging and reporting
    pub fn definition(&self) -> String {
        self.definitions.join(". Or: ")
    }

    /// Word, part of speech, definitions and synset members
    fn block(&self) -> String {
        let mut lines = vec![format!("Word: {}", self.word)];
        if let Some(pos) = self.pos.as_deref().and_then(pos_label) {
            lines.push(format!("Part of speech: {pos}"));
        }
        let synonyms = self.synonym_list();
        let synsuffix = if synonyms.is_empty() {
            String::new()
        } else {
            format!("; {synonyms}")
        };
        if self.definitions.len() == 1 {
            lines.push(format!("Definition: {}{synsuffix}", self.definitions[0]));
        } else {
            for (i, definition) in self.definitions.iter().enumerate() {
                lines.push(format!("Definition {}: {definition}", i + 1));
            }
            if !synonyms.is_empty() {
                lines.push(format!("Synonyms: {synonyms}"));
            }
        }
        format!("{}\n", lines.join("\n"))
    }

    /// Up to four already-pruned synset members.
    fn synonym_list(&self) -> String {
        self.synonyms
            .iter()
            .take(4)
            .cloned()
            .collect::<Vec<_>>()
            .join(", ")
    }
}

/// `WordNet` data-file POS marker as a word.
fn pos_label(marker: &str) -> Option<&'static str> {
    match marker {
        "n" => Some("noun"),
        "v" => Some("verb"),
        "a" | "s" => Some("adjective"),
        "r" => Some("adverb"),
        _ => None,
    }
}

/// Result of one prompt invocation.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Outcome {
    Accepted,
    Rejected,
    Duplicate,
    RequestFailed,
}

impl Outcome {
    pub fn as_str(self) -> &'static str {
        match self {
            Outcome::Accepted => "accepted",
            Outcome::Rejected => "rejected",
            Outcome::Duplicate => "duplicate",
            Outcome::RequestFailed => "request_failed",
        }
    }
}

/// Every prompt invocation, including the ones that produced no candidate.
#[derive(Debug, Clone)]
pub struct Attempt {
    pub prompt_index: usize,
    pub prompt_label: &'static str,
    pub prompt_text: String,
    pub raw: String,
    pub cleaned: String,
    pub outcome: Outcome,
}

#[derive(Debug, Clone)]
pub struct Generation {
    pub candidates: Vec<Candidate>,
    pub attempts: Vec<Attempt>,
}

struct CluePrompt {
    label: &'static str,
    text: String,
    uses_definition: bool,
}

fn prompt_clues(ctx: &ClueContext) -> [CluePrompt; 6] {
    let word = &ctx.word;
    let context = ctx.block();
    let synonym_note = if ctx.synonyms.is_empty() {
        ""
    } else {
        "If necessary, a synonym may be woven into the clue to make it easier to guess, \
        but never append them as a comma or semicolon separated list.\n"
    };
    [
        CluePrompt {
            label: "clue-from-sense",
            text: format!(
                "Generate a crossword clue for the provided word so that the word can be easily guessed. \
                The definition should serve only as context to inform the correct meaning.\n\
                Reply with ONLY the clue. Do not include the word itself or any word containing it, including inflections and related forms.\n\
                {synonym_note}\
                {context}\
                Clue:"
            ),
            uses_definition: true,
        },
        CluePrompt {
            label: "clue-simple",
            text: format!(
                "Provide a crossword clue for this word. \
                Include context needed to make the word easy to guess.\n\
                Reply with ONLY the clue, never use the answer word or any word containing it.\n\
				{synonym_note}\
                {context}\
                Clue:"
            ),
            uses_definition: true,
        },
        CluePrompt {
            label: "descriptive-clue",
            text: format!(
                "Provide a new descriptive clue for this word so that someone could guess the word given the output.\n\
                Output must only include the clue, no other text.\n\
                {synonym_note}\
                {context}\
                Clue:"
            ),
            uses_definition: true,
        },
        CluePrompt {
            label: "brief-hint",
            text: format!(
                "Give a brief crossword hint for the provided word/definition so that the word can be guessed easily.\n\
                Reply with ONLY the hint, no other text. Do not include the word or any text that contains the word.\n\
                {synonym_note}\
                {context}\
                Hint:"
            ),
            uses_definition: true,
        },
        CluePrompt {
            label: "blind-clue",
            text: format!(
                "Construct a clear and concise crossword clue for the given word.\n\
                DO NOT use the word in the response or give away the word in any way.\n\
                Only return a clue that can be used to guess the word.\n\
                Word: {word}\n\
                Clue: "
            ),
            uses_definition: false,
        },
        CluePrompt {
            label: "blind-hint",
            text: format!(
                "In simple, brief language, Provide a definition that can be used as a hint for the given word.\n\
                DO NOT use the word in response. Only return a hint which can be used to guess the word.\n\
                Word: {word}\n\
                Definition: "
            ),
            uses_definition: false,
        },
    ]
}

pub async fn collect_candidates(
    client: &reqwest::Client,
    port: u16,
    model_id: &str,
    ctx: &ClueContext,
) -> Generation {
    let prompts = prompt_clues(ctx);
    let word = &ctx.word;
    let mut candidates = Vec::new();
    let mut attempts = Vec::new();

    tracing::info!("clue context for '{word}':\n{}", ctx.block());
    for (index, prompt) in prompts.iter().enumerate() {
        let mut attempt = Attempt {
            prompt_index: index,
            prompt_label: prompt.label,
            prompt_text: prompt.text.clone(),
            raw: String::new(),
            cleaned: String::new(),
            outcome: Outcome::RequestFailed,
        };

        match query_llm(client, port, model_id, &prompt.text, 40, 0.7, word).await {
            Ok(content) => {
                let mut clean = clean_hint(&content);
                attempt.raw = content;

                let mut corrections: Vec<String> = Vec::new();
                let mut failures = validation_failures(&clean, word);
                let mut previous = clean.clone();

                for &temperature in &RETRY_TEMPERATURES {
                    if failures.is_empty() {
                        break;
                    }
                    for failure in &failures {
                        let instruction = failure.instruction(word);
                        if !corrections.contains(&instruction) {
                            corrections.push(instruction);
                        }
                    }
                    let retry_prompt = format!(
                        "{}\n\nPrevious rejected attempt:\n{previous}\n\n{}",
                        corrections.join("\n"),
                        prompt.text
                    );
                    match query_llm(client, port, model_id, &retry_prompt, 40, temperature, word)
                        .await
                    {
                        Ok(retry_content) => {
                            let retry_clean = clean_hint(&retry_content);
                            attempt.raw = format!(
                                "{}\n--- retry after {failures:?} ---\n{retry_content}",
                                attempt.raw
                            );
                            failures = validation_failures(&retry_clean, word);
                            if failures.is_empty() {
                                clean.clone_from(&retry_clean);
                            }
                            previous = retry_clean;
                        }
                        Err(e) => {
                            tracing::warn!(
                                "retry query failed on attempt {} for word '{word}': {e}",
                                index + 1
                            );
                            break;
                        }
                    }
                }

                attempt.cleaned.clone_from(&clean);

                if !is_basic_valid(&clean, word) {
                    attempt.outcome = Outcome::Rejected;
                } else if candidates
                    .iter()
                    .any(|c: &Candidate| c.hint.eq_ignore_ascii_case(&clean))
                {
                    attempt.outcome = Outcome::Duplicate;
                } else {
                    attempt.outcome = Outcome::Accepted;
                    candidates.push(Candidate {
                        prompt_index: index,
                        hint: clean,
                        used_definition: prompt.uses_definition,
                    });
                }
            }
            Err(e) => {
                tracing::warn!(
                    "LLM query failed on attempt {} for word '{word}': {e}",
                    index + 1
                );
            }
        }

        attempts.push(attempt);
    }

    Generation {
        candidates,
        attempts,
    }
}

fn clean_hint(content: &str) -> String {
    static RE_LEN: OnceLock<Regex> = OnceLock::new();
    let re_len = RE_LEN.get_or_init(|| Regex::new(r"\s*\(\d+\)\s*$").unwrap());

    let cleaned = content
        .lines()
        .next()
        .unwrap_or(content)
        .trim()
        .trim_matches(|c: char| {
            c == '"' || c == '.' || c == '\n' || c == '\'' || c == '`' || c == '*'
        })
        .trim()
        .to_string();

    re_len.replace(&cleaned, "").into_owned()
}

pub(crate) fn is_basic_valid(hint: &str, word: &str) -> bool {
    validation_failures(hint, word).is_empty()
}

#[cfg(test)]
mod context_tests {
    use super::*;

    fn ctx() -> ClueContext {
        ClueContext::with_synonyms(
            "rant",
            "a loud bombastic declamation",
            Some("n".to_string()),
            &["harangue".to_string(), "ranting".to_string()],
        )
    }

    #[test]
    fn block_includes_pos_and_kept_synonyms() {
        let block = ctx().block();
        assert!(block.contains("Part of speech: noun"));
        assert!(block.contains("harangue"));
        assert!(!block.contains("ranting"));
    }

    #[test]
    fn block_omits_absent_metadata() {
        let block = ClueContext::new("rant", "a loud declamation").block();
        assert!(!block.contains("Part of speech"));
        assert!(!block.contains("Other words"));
    }

    #[test]
    fn underscore_members_are_dropped_and_list_caps_at_four() {
        let c = ClueContext::with_synonyms(
            "rant",
            "a loud declamation",
            Some("n".to_string()),
            &[
                "mouth_off".to_string(),
                "harangue".to_string(),
                "tirade".to_string(),
                "diatribe".to_string(),
                "screed".to_string(),
                "blast".to_string(),
            ],
        );
        assert_eq!(c.synonym_list(), "harangue, tirade, diatribe, screed");
    }

    #[test]
    fn near_spellings_and_markers_are_pruned() {
        let c = ClueContext::with_synonyms(
            "poser",
            "an impostor",
            Some("n".to_string()),
            &["poseur".to_string(), "impostor".to_string()],
        );
        assert_eq!(c.synonym_list(), "impostor");

        let c = ClueContext::with_synonyms(
            "mixed",
            "an assortment",
            Some("s".to_string()),
            &["sundry(a)".to_string(), "motley".to_string()],
        );
        assert_eq!(c.synonym_list(), "sundry, motley");
    }

    #[test]
    fn empty_synonym_list_is_omitted_from_block() {
        let c = ClueContext::with_synonyms(
            "sales",
            "income received for goods",
            Some("n".to_string()),
            &["gross_sales".to_string(), "gross_revenue".to_string()],
        );
        assert_eq!(c.synonyms, Vec::<String>::new());
        assert!(!c.block().contains("Synonyms:"));
    }

    #[test]
    fn synonym_listing_and_similar_are_handled() {
        assert!(!is_basic_valid(
            "a notable achievement; synonym: effort",
            "feat"
        ));
        assert!(!is_basic_valid("remove a bar from a door", "unbar"));
    }

    #[test]
    fn blind_prompts_carry_no_definition_or_synonyms() {
        let prompts = prompt_clues(&ctx());
        for prompt in prompts.iter().filter(|p| !p.uses_definition) {
            assert!(!prompt.text.contains("bombastic"));
            assert!(!prompt.text.contains("harangue"));
        }
    }
}
