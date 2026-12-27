use crate::mini_crossword::systemone::{self, Answer, Question};
use mindgames::dictionary::Sense;
use serde_json::json;
use std::collections::BTreeMap;

/// Choice API option ceiling, words with more enter additional batches and get compared again
const MAX_CHOICE_OPTIONS: usize = 12;

/// Runner-up is kept when it trails the leader by no more than this.
pub const DEFAULT_DELTA: f64 = 0.05;

/// Synset members shown per sense in the choice context
const MAX_SENSE_MEMBERS: usize = 2;

/// A sense scored by the decision model
#[derive(Debug, Clone, Copy)]
pub struct RankedSense {
    pub index: usize,
    pub probability: f64,
}

#[derive(Debug)]
pub enum SenseError {
    NoSenses,
    Request(systemone::SystemOneError),
    UnexpectedAnswer(String),
}

impl std::fmt::Display for SenseError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::NoSenses => write!(f, "no senses to rank"),
            Self::Request(e) => write!(f, "sense ranking request failed: {e}"),
            Self::UnexpectedAnswer(m) => write!(f, "unexpected sense ranking answer: {m}"),
        }
    }
}

impl std::error::Error for SenseError {}

impl From<systemone::SystemOneError> for SenseError {
    fn from(err: systemone::SystemOneError) -> Self {
        Self::Request(err)
    }
}

/// synset members that identify a sense
fn sense_members(word: &str, members: &[String]) -> String {
    members
        .iter()
        .filter(|m| !m.eq_ignore_ascii_case(word))
        .take(MAX_SENSE_MEMBERS)
        .cloned()
        .collect::<Vec<_>>()
        .join(", ")
}

/// commonness probabilities for one batch of senses
async fn choice_probabilities(
    client: &reqwest::Client,
    port: u16,
    model_id: &str,
    word: &str,
    senses: &[Sense],
    indices: &[usize],
) -> Result<BTreeMap<usize, f64>, SenseError> {
    let mut criteria = BTreeMap::new();
    for &i in indices {
        let sense = &senses[i];
        let members = sense_members(word, &sense.members);
        let description = if members.is_empty() {
            format!("[{}] {}", sense.pos, sense.definition)
        } else {
            format!("[{}] {} | synonyms: {members}", sense.pos, sense.definition)
        };
        criteria.insert(format!("sense_{i}"), description);
    }

    let mut questions = BTreeMap::new();
    questions.insert(
        "common".to_string(),
        Question::Choice {
            instructions: format!(
                "Which sense of '{word}' is the most common in everyday use? \
                 Choose the sense most people would mean first."
            ),
            criteria,
        },
    );
    let state = json!({ "word": word });

    let resp = systemone::systemone(client, port, model_id, &state, &questions).await?;
    let Some(Answer::Choice { probabilities, .. }) = resp.answers.get("common") else {
        return Err(SenseError::UnexpectedAnswer(
            "expected choice answer".into(),
        ));
    };

    let mut scored = BTreeMap::new();
    for &i in indices {
        let p = probabilities
            .get(&format!("sense_{i}"))
            .copied()
            .unwrap_or(0.0);
        scored.insert(i, p);
    }
    Ok(scored)
}

/// Orders senses by commonness probability in descending order
/// words larger than the batch size are reduced by per-batch runoffs keeping the
/// top two of each batch, so the global top two always survive. Only senses
/// compared together in the final round are returned, so all probabilities are
/// mutually comparable.
///
/// # Errors
/// Returns `SenseError` when the slice is empty, a request fails, or the router
/// answers without a choice.
pub async fn rank_senses(
    client: &reqwest::Client,
    port: u16,
    model_id: &str,
    word: &str,
    senses: &[Sense],
) -> Result<Vec<RankedSense>, SenseError> {
    if senses.is_empty() {
        return Err(SenseError::NoSenses);
    }
    if senses.len() == 1 {
        return Ok(vec![RankedSense {
            index: 0,
            probability: 1.0,
        }]);
    }

    let mut primaries: Vec<usize> = Vec::new();
    for (i, sense) in senses.iter().enumerate() {
        if !primaries.iter().any(|&p| senses[p].pos == sense.pos) {
            primaries.push(i);
        }
    }

    let mut pool: Vec<usize> = (0..senses.len()).collect();
    loop {
        if pool.len() <= MAX_CHOICE_OPTIONS {
            let scored = choice_probabilities(client, port, model_id, word, senses, &pool).await?;
            let mut ranked: Vec<RankedSense> = pool
                .iter()
                .map(|&i| RankedSense {
                    index: i,
                    probability: scored[&i],
                })
                .collect();
            ranked.sort_by(|a, b| b.probability.total_cmp(&a.probability));
            return Ok(ranked);
        }

        let mut survivors: Vec<usize> = Vec::new();
        for chunk in pool.chunks(MAX_CHOICE_OPTIONS) {
            let scored = choice_probabilities(client, port, model_id, word, senses, chunk).await?;
            let mut batch: Vec<usize> = chunk.to_vec();
            batch.sort_by(|a, b| scored[b].total_cmp(&scored[a]));
            survivors.extend(batch.iter().take(2).copied());
        }
        for primary in &primaries {
            if !survivors.contains(primary) {
                survivors.push(*primary);
            }
        }
        pool = survivors;
    }
}

/// The leading sense, plus the runner-up when it is within `delta` of it
#[must_use]
pub fn top_senses(ranked: &[RankedSense], delta: f64) -> Vec<RankedSense> {
    let Some(first) = ranked.first() else {
        return Vec::new();
    };
    let mut top = vec![*first];
    if let Some(second) = ranked.get(1)
        && first.probability - second.probability <= delta
    {
        top.push(*second);
    }
    top
}
