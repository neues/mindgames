use crate::mini_crossword::candidates::Candidate;
use crate::mini_crossword::systemone::{self, Answer, Question};
use std::collections::BTreeMap;

/// # Panics
/// Panics if `DECISION_MODEL` has no file stem
pub fn decision_model_id() -> &'static str {
    static ID: std::sync::OnceLock<String> = std::sync::OnceLock::new();
    ID.get_or_init(|| {
        std::path::Path::new(mindgames::config::DECISION_MODEL)
            .file_stem()
            .and_then(|s| s.to_str())
            .expect("DECISION_MODEL has no file stem")
            .to_string()
    })
    .as_str()
}

#[derive(Clone, Copy)]
pub struct Scores {
    pub accurate: f64,
    pub ease: f64,
    pub solver: f64,
}

/// correctness probability and ease ranking
pub fn questions(word: &str, used_definition: bool) -> BTreeMap<String, Question> {
    let accurate = if used_definition {
        format!(
            "Is the clue a true and correct description of {word}, matching the definition? \
             A clue that describes a different thing, or misstates a fact about {word}, is not correct."
        )
    } else {
        format!(
            "Is the clue a true and correct description of {word}? \
             A clue that describes a different thing, or misstates a fact about {word}, is not correct."
        )
    };
    let mut q = BTreeMap::new();
    q.insert(
        "accurate".to_string(),
        Question::Noul {
            instructions: accurate,
            criteria: None,
        },
    );
    q.insert(
        "ease".to_string(),
        Question::Score {
            instructions: format!(
                "A solver sees only the clue, not the word or its definition. \
                 How easily would an average adult solver arrive at {word} from that clue?"
            ),
            criteria: vec![
                "unguessable".to_string(),
                "very hard to guess".to_string(),
                "guessable with effort".to_string(),
                "easy to guess".to_string(),
                "immediately obvious".to_string(),
            ],
        },
    );
    // predicts the solver's answer rather than rating phrasing
    q.insert(
        "solver".to_string(),
        Question::Score {
            instructions: format!(
                "A solver reads only the clue and knows the answer is {} letters long. \
                 The answer is {word}. What would a typical adult solver write down?",
                word.chars().count()
            ),
            criteria: vec![
                "a different word".to_string(),
                "probably a different word".to_string(),
                "possibly this word".to_string(),
                "probably this word".to_string(),
                "this word, immediately".to_string(),
            ],
        },
    );
    q
}

pub fn extract_scores(resp: &systemone::SystemOneResponse) -> Scores {
    let mut accurate = f64::NAN;
    let mut ease = f64::NAN;
    let mut solver = f64::NAN;
    for (name, answer) in &resp.answers {
        match (name.as_str(), answer) {
            ("accurate", Answer::Noul { noul, .. }) => accurate = *noul,
            ("ease", Answer::Score { score, .. }) => ease = *score / 4.0,
            ("solver", Answer::Score { score, .. }) => solver = *score / 4.0,
            _ => {}
        }
    }
    Scores {
        accurate,
        ease,
        solver,
    }
}

pub async fn judge_candidate(
    client: &reqwest::Client,
    port: u16,
    word: &str,
    def: &str,
    candidate: &Candidate,
) -> Option<(Scores, String)> {
    let state = if candidate.used_definition {
        serde_json::json!({"word": word, "definition": def, "clue": candidate.hint})
    } else {
        serde_json::json!({"word": word, "clue": candidate.hint})
    };

    let resp = match systemone::systemone(
        client,
        port,
        decision_model_id(),
        &state,
        &questions(word, candidate.used_definition),
    )
    .await
    {
        Ok(r) => r,
        Err(e) => {
            tracing::warn!("judge failed for '{}': {e}", candidate.hint);
            return None;
        }
    };

    let scores = extract_scores(&resp);
    if !scores.accurate.is_finite() || !scores.ease.is_finite() {
        tracing::warn!("judge returned incomplete answers for '{}'", candidate.hint);
        return None;
    }
    tracing::debug!(
        "judge '{}': accurate={:.3} ease={:.3} solver={:.3}",
        candidate.hint,
        scores.accurate,
        scores.ease,
        scores.solver,
    );
    let raw = serde_json::to_string(&resp).ok()?;
    Some((scores, raw))
}
