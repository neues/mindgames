use crate::mini_crossword::candidates::{
    Candidate, ClueContext, Generation, collect_candidates, is_basic_valid,
};
use crate::mini_crossword::llm::{LlmGuard, http_client};
use crate::mini_crossword::{judge, senses};
use mindgames::{config, dictionary};
use std::{collections::HashMap, path::Path};

/// Accuracy at or above which the easiest clue is chosen; below it the most
/// accurate clue is chosen instead.
const ACCURACY_FLOOR: f64 = 0.45;

/// Selects the one or two most common senses and rebuilds each context from them.
async fn select_senses(
    guard: &LlmGuard,
    client: &reqwest::Client,
    contexts: &[ClueContext],
) -> Vec<ClueContext> {
    let sense_map = match dictionary::collect_senses(Path::new(config::WORDNET_DIR)) {
        Ok(map) => map,
        Err(e) => {
            tracing::warn!("sense ranking unavailable: {e}; using stored definitions");
            return contexts.to_vec();
        }
    };
    if let Err(e) = guard.load_model(judge::decision_model_id()).await {
        tracing::warn!("sense ranking model unavailable: {e}; using stored definitions");
        return contexts.to_vec();
    }

    let mut selected = Vec::new();
    for ctx in contexts {
        let Some(word_senses) = sense_map.get(&ctx.word.to_lowercase()) else {
            selected.push(ctx.clone());
            continue;
        };
        match senses::rank_senses(
            client,
            guard.port(),
            judge::decision_model_id(),
            &ctx.word,
            word_senses,
        )
        .await
        {
            Ok(ranked) => {
                let top = senses::top_senses(&ranked, senses::DEFAULT_DELTA);
                if top.is_empty() {
                    selected.push(ctx.clone());
                    continue;
                }
                let definitions: Vec<String> = top
                    .iter()
                    .map(|r| word_senses[r.index].definition.clone())
                    .collect();
                let synonyms: Vec<String> = if top.len() == 1 {
                    word_senses[top[0].index].members.clone()
                } else {
                    Vec::new() // drop synonyms in 2 sense cases for now, maybe give each its own clue context later
                };
                let lead = &word_senses[top[0].index];
                selected.push(ClueContext::with_definitions(
                    &ctx.word,
                    &definitions,
                    Some(lead.pos.to_string()),
                    &synonyms,
                ));
            }
            Err(e) => {
                tracing::warn!("sense ranking failed for '{}': {e}", ctx.word);
                selected.push(ctx.clone());
            }
        }
    }
    selected
}

pub async fn generate_hints(guard: &LlmGuard, contexts: &[ClueContext]) -> HashMap<String, String> {
    let port = guard.port();
    let qwen_id = guard.model_id().to_string();
    let client = http_client();
    let mut hints_map = HashMap::new();

    // senses are unordered in OEWN so I have to do something bad: use decision model to order them
    // rank senses based on commonness with decision model and keep the top one or two per word
    let mut selected = select_senses(guard, &client, contexts).await;

    // generate every candidate with the generation model
    if let Err(e) = guard.load_model(&qwen_id).await {
        tracing::error!(
            "generate_hints: generation model unavailable: {e}; using stored definitions"
        );
        selected = contexts.to_vec();
    }
    let mut generated: Vec<Generation> = Vec::new();
    for ctx in &selected {
        generated.push(collect_candidates(&client, port, &qwen_id, ctx).await);
    }

    // Group senses by word so their candidates compete in one selection
    let mut order: Vec<String> = Vec::new();
    let mut groups: HashMap<String, Vec<usize>> = HashMap::new();
    for (i, ctx) in selected.iter().enumerate() {
        let key = ctx.word.to_uppercase();
        if !groups.contains_key(&key) {
            order.push(key.clone());
        }
        groups.entry(key).or_default().push(i);
    }

    // Swap back to the decision model then judge.
    if let Err(e) = guard.load_model(judge::decision_model_id()).await {
        tracing::error!("generate_hints: decision model unavailable: {e}; using candidates");
        for key in &order {
            let idxs = &groups[key];
            let ctx = &selected[idxs[0]];
            let selection =
                fallback_hint(&generated[idxs[0]].candidates, &ctx.word, &ctx.definition())
                    .or_else(|| synonym_hint(ctx))
                    .unwrap_or_else(|| definition_hint(&ctx.definition()));
            hints_map.insert(key.clone(), selection.hint);
        }
        return hints_map;
    }

    for key in &order {
        let idxs = &groups[key];
        let primary = &selected[idxs[0]];
        let mut judged: Vec<(&Candidate, judge::Scores)> = Vec::new();
        let mut per_sense: Vec<Vec<(&Candidate, judge::Scores)>> = Vec::new();
        for &i in idxs {
            let ctx = &selected[i];
            let mut subset: Vec<(&Candidate, judge::Scores)> = Vec::new();
            for candidate in &generated[i].candidates {
                if let Some((scores, _)) =
                    judge::judge_candidate(&client, port, &ctx.word, &ctx.definition(), candidate)
                        .await
                {
                    subset.push((candidate, scores));
                }
            }
            judged.extend(subset.iter().copied());
            per_sense.push(subset);
        }

        let selection = select_hint(&judged, &primary.word, &primary.definition())
            .or_else(|| {
                fallback_hint(
                    &generated[idxs[0]].candidates,
                    &primary.word,
                    &primary.definition(),
                )
            })
            .or_else(|| synonym_hint(primary))
            .unwrap_or_else(|| definition_hint(&primary.definition()));

        for (j, &i) in idxs.iter().enumerate() {
            let belongs = per_sense[j].iter().any(|(c, _)| c.hint == selection.hint);
            report_word(
                &selected[i],
                &generated[i],
                &per_sense[j],
                if belongs { Some(&selection) } else { None },
            );
        }
        hints_map.insert(key.clone(), selection.hint);
    }

    guard.unload_model(judge::decision_model_id()).await;
    hints_map
}

pub(crate) struct Selection {
    pub(crate) hint: String,
    pub(crate) source: &'static str,
}

/// Prints the per-word report: header, judged candidates ordered by ease, and
/// any selection that did not come from a judged candidate.
pub(crate) fn report_word(
    ctx: &ClueContext,
    generation: &Generation,
    judged: &[(&Candidate, judge::Scores)],
    selected: Option<&Selection>,
) {
    let selected_hint = selected.map(|s| s.hint.as_str());
    let synsuffix = if ctx.synonyms.is_empty() {
        String::new()
    } else {
        format!("; {}", ctx.synonyms.join(", "))
    };
    println!(
        "word '{}' [{}] ({} of {} prompts accepted): {}{}",
        ctx.word,
        ctx.pos.as_deref().unwrap_or("?"),
        generation.candidates.len(),
        generation.attempts.len(),
        ctx.definition(),
        synsuffix
    );
    let mut ordered = judged.to_vec();
    ordered.sort_by(|a, b| b.1.ease.total_cmp(&a.1.ease));
    for (candidate, scores) in ordered {
        let judge::Scores {
            accurate,
            ease,
            solver,
        } = scores;
        let label = generation
            .attempts
            .iter()
            .find(|a| a.prompt_index == candidate.prompt_index)
            .map_or("?", |a| a.prompt_label);
        let marker = if selected_hint == Some(candidate.hint.as_str()) {
            "  <-- selected"
        } else {
            ""
        };
        println!(
            "  [{label}] '{}' | accurate={accurate:.3} ease={ease:.3} solver={solver:.3}{marker}",
            candidate.hint
        );
    }
    if let Some(sel) = selected
        && !judged.iter().any(|(c, _)| c.hint == sel.hint)
    {
        println!("  [def] '{}' | source={}", sel.hint, sel.source);
    }
    if selected.is_none() {
        println!("  (no safe hint)");
    }
}

/// Every candidate already passed `is_basic_valid`; the raw definition has not, oh well
fn fallback_hint(candidates: &[Candidate], word: &str, def: &str) -> Option<Selection> {
    if let Some(c) = candidates.first() {
        return Some(Selection {
            hint: c.hint.clone(),
            source: "candidate",
        });
    }
    if is_basic_valid(def, word) {
        return Some(Selection {
            hint: def.to_string(),
            source: "definition",
        });
    }
    None
}

/// Correctness gate, then easiest clue, then definition
pub(crate) fn select_hint(
    judged: &[(&Candidate, judge::Scores)],
    word: &str,
    def: &str,
) -> Option<Selection> {
    if let Some((c, _)) = judged
        .iter()
        .filter(|(_, s)| s.accurate >= ACCURACY_FLOOR)
        .max_by(|a, b| a.1.ease.total_cmp(&b.1.ease))
    {
        return Some(Selection {
            hint: c.hint.clone(),
            source: "floor",
        });
    }
    if let Some((c, _)) = judged
        .iter()
        .max_by(|a, b| a.1.accurate.total_cmp(&b.1.accurate))
    {
        return Some(Selection {
            hint: c.hint.clone(),
            source: "below-floor",
        });
    }
    if is_basic_valid(def, word) {
        return Some(Selection {
            hint: def.to_string(),
            source: "definition",
        });
    }
    None
}

/// Joined synset members as a second-to-last-resort clue, skipping members that reveal
/// the answer.
fn synonym_hint(ctx: &ClueContext) -> Option<Selection> {
    let list = ctx
        .synonyms
        .iter()
        .filter(|s| is_basic_valid(s.as_str(), &ctx.word))
        .cloned()
        .collect::<Vec<_>>()
        .join(", ");
    if list.is_empty() {
        return None;
    }
    Some(Selection {
        hint: list,
        source: "synonyms",
    })
}

/// Raw definition as the final resort, including when it contains the answer
/// word. Used only after every validated route has produced nothing.
fn definition_hint(def: &str) -> Selection {
    Selection {
        hint: def.to_string(),
        source: "definition-unchecked",
    }
}

#[cfg(test)]
mod select_hint_tests {
    use super::*;
    use crate::mini_crossword::judge::Scores;

    fn candidate(hint: &str, used_definition: bool) -> Candidate {
        Candidate {
            prompt_index: 0,
            hint: hint.to_string(),
            used_definition,
        }
    }

    fn scores(accurate: f64, ease: f64) -> Scores {
        Scores {
            accurate,
            ease,
            solver: f64::NAN,
        }
    }
    #[test]
    fn floor_pass_picks_easiest() {
        let a = candidate("obscure clue", true);
        let b = candidate("obvious clue", true);
        let judged = vec![(&a, scores(0.9, 0.2)), (&b, scores(0.6, 0.8))];
        let sel = select_hint(&judged, "apple", "the definition").unwrap();
        assert_eq!(sel.hint, "obvious clue");
        assert_eq!(sel.source, "floor");
    }

    #[test]
    fn accuracy_gate_excludes_inaccurate_clue() {
        let a = candidate("wrong but easy", true);
        let b = candidate("right but harder", true);
        let judged = vec![(&a, scores(0.1, 0.9)), (&b, scores(0.8, 0.3))];
        let sel = select_hint(&judged, "knee", "the definition").unwrap();
        assert_eq!(sel.hint, "right but harder");
        assert_eq!(sel.source, "floor");
    }

    #[test]
    fn below_floor_candidate_outranks_definition() {
        let a = candidate("weak clue", false);
        let judged = vec![(&a, scores(0.2, 0.2))];
        let sel = select_hint(&judged, "apple", "a common red fruit").unwrap();
        assert_eq!(sel.hint, "weak clue");
        assert_eq!(sel.source, "below-floor");
    }

    #[test]
    fn safe_definition_when_nothing_judged() {
        let judged: Vec<(&Candidate, Scores)> = vec![];
        let sel = select_hint(&judged, "apple", "a common red fruit").unwrap();
        assert_eq!(sel.hint, "a common red fruit");
        assert_eq!(sel.source, "definition");
    }

    #[test]
    fn unchecked_definition_when_nothing_valid() {
        let candidates: Vec<Candidate> = vec![];
        let word = "champagne";
        let def = "a white sparkling wine produced in Champagne";
        let ctx = ClueContext {
            word: word.to_string(),
            definitions: vec![def.to_string()],
            pos: Some("n".to_string()),
            synonyms: vec!["champagne".to_string()],
        };
        let selection = fallback_hint(&candidates, word, def)
            .or_else(|| synonym_hint(&ctx))
            .unwrap_or_else(|| definition_hint(def));
        assert_eq!(selection.hint, def);
        assert_eq!(selection.source, "definition-unchecked");
    }
}
