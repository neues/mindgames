# mini_crossword

Generates the daily mini crossword: word selection, clue generation, clue selection.

## Flow

1. `db::fetch_clue_contexts` loads each word's primary-sense definition, part of speech and synset members. Synonyms are pruned at construction (`ClueContext::with_synonyms`).
2. `candidates::collect_candidates` sends **6 prompts** to the generation model. Prompts 1–4 include the definition; prompts 5–6 (`blind-clue`, `blind-definition`) omit it.
3. Responses are cleaned, validated and deduplicated. A validation failure retries once at higher temperature with an instruction naming the specific failure to improve output.
4. The router swaps to the decision model, which scores each surviving candidate (`judge::judge_candidate`).
5. `hints::select_hint` chooses one clue. Fallbacks guarantee every word gets a hint.

## Validation

`text_utilities::validation_failure` rejects: under 3 or over 100 characters, text containing the answer word, the word "synonym", a shared substring of 5+ characters with the answer, and non-Latin characters (underscores included).

## Selection

Candidates at or above `ACCURACY_FLOOR` are ranked by `ease`. if none qualify, the highest-accuracy candidate wins. Then, in order: the definition if it validates, the first candidate, the raw definition unchecked. This unfortunately may reveal the word but it seems exceedingly rare that all prompts fail the checks.

## Known limitations

- As far as I can tell, OEWN doesn't provide a reliable way to order senses by commonness, and there are no other trustworthy open source options that provide this.
- To mitigate this, senses are sorted by part of speech. This is an unfortunate consession which I hope to revisit.
- Prompts 5–6 attempt mitigate this by withholding the definition and relying on training data. They often produce the better clue, but sometimes fail, and are not always selected.
- Decision-model scores are flawed: `accurate` measures agreement with the stored definition rather than clue quality. Adjustments to prompts could improve this.

## Diagnostic dump

From the repo root:

    just dev-backend -- dump-clues

Writes `/tmp/clue-candidates.csv` (every prompt attempt, scores, selection) and `/tmp/clue-prompts.csv` (prompt texts). `Solver` in `dump.rs` is promising judge.
