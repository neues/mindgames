use crate::mini_crossword::candidates::{
    Candidate, ClueContext, Generation, collect_candidates, is_basic_valid,
};
use crate::mini_crossword::judge;
use crate::mini_crossword::llm::{LlmGuard, http_client};
use std::collections::HashMap;

/// Accuracy at or above which the easiest clue is chosen; below it the most
/// accurate clue is chosen instead.
const ACCURACY_FLOOR: f64 = 0.55;

pub async fn generate_hints(guard: &LlmGuard, contexts: &[ClueContext]) -> HashMap<String, String> {
    let port = guard.port();
    let qwen_id = guard.model_id().to_string();
    let client = http_client();
    let mut hints_map = HashMap::new();

    // Phase 1: generate every candidate with the generation model.
    let mut generated: Vec<(&ClueContext, Generation)> = Vec::new();
    for ctx in contexts {
        let generation = collect_candidates(&client, port, &qwen_id, ctx).await;
        generated.push((ctx, generation));
    }

    // Phase 2: swap to the decision model once, then judge.
    if let Err(e) = guard.load_model(judge::decision_model_id()).await {
        tracing::error!("generate_hints: decision model unavailable: {e}; using candidates");
        for (ctx, generation) in &generated {
            let selection = fallback_hint(&generation.candidates, &ctx.word, &ctx.definition)
                .or_else(|| synonym_hint(ctx))
                .unwrap_or_else(|| definition_hint(&ctx.definition));
            report_word(ctx, generation, &[], Some(&selection));
            hints_map.insert(ctx.word.to_uppercase(), selection.hint);
        }
        return hints_map;
    }

    for (ctx, generation) in &generated {
        let word = &ctx.word;
        let def = &ctx.definition;
        let candidates = &generation.candidates;
        let mut judged: Vec<(&Candidate, judge::Scores)> = Vec::new();
        for candidate in candidates {
            if let Some((scores, _)) =
                judge::judge_candidate(&client, port, word, def, candidate).await
            {
                judged.push((candidate, scores));
            }
        }
        let selection = select_hint(&judged, word, def)
            .or_else(|| fallback_hint(candidates, word, def))
            .or_else(|| synonym_hint(ctx))
            .unwrap_or_else(|| definition_hint(def));
        report_word(ctx, generation, &judged, Some(&selection));
        hints_map.insert(word.to_uppercase(), selection.hint);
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
        ctx.definition,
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
            definition: def.to_string(),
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
