# mini_crossword

Generates the daily mini crossword: puzzle generation/word selection, sense selection, clue generation, clue selection.

## Flow

1. `db::fetch_clue_contexts` looks up each requested word in `word_definitions` and keeps only its first stored sense, giving one definition, part of speech, and synonym list per word. These senses are not stored by commonness. Synonyms are pruned on read (`ClueContext::with_synonyms`). Results come back ordered by word, and a word with no `position = 1` row is skipped.
2. `hints::select_senses` loads OEWN senses (`dictionary::collect_senses`), ranks them with the decision model (`senses::rank_senses`), and returns the top sense (`senses::top_senses`), and the runner-up when it is within `DEFAULT_DELTA`. If sense loading or ranking fails, the stored context is used.
3. Word, Selected senses, POS, synonyms make up `ClueContext`: `definitions` holds the selected glosses in ranked order, `definition()` joins them with `. Or: `, Synset members (synonyms) from selected senses are dropped unless there is only one sense.
4. `candidates::collect_candidates` sends **6 prompts** to the generation model. Prompts 1–4 include the context definitions; prompts 5–6 (`blind-clue`, `blind-hint`) omit them.
5. Responses are cleaned, validated and deduplicated. A validation failure retries up to two times at higher temperature with accumulated instructions naming the specific failure.
6. The router swaps back to the decision model, which scores each surviving candidate (`judge::judge_candidate`).
7. `hints::select_hint` chooses one clue. Fallbacks guarantee every word gets a hint.

## Sense ranking

`senses::rank_senses` asks which sense is most common in everyday use. It batches choices at (`CHOICE_BATCH_SIZE`). For larger words, the top two from each batch advance. Only the final compared senses are returned, eliminated senses do not have comparable final-round probabilities.

Choice criteria include POS, definition, and up to two non-lemma synset members (`MAX_SENSE_MEMBERS`). Validation below is not applied in this evaluation.

WordNet adjective markers such as `prior(a)` are stripped by `dictionary::strip_marker` before sense extraction.

## Validation

`text_utilities::validation_failures` rejects:

- under 3 or over 100 characters
- text containing the answer word or tokens containing it
- near-spelling tokens, using an edit-distance bound and simple stems
- a shared substring of 4+ characters with the answer
- the word "synonym" or semicolon-separated listings
- global forbidden text (`FORBIDDEN_TEXT`, "a word")
- answer-specific banned text (`FORBIDDEN_TEXT_MAP`, `nine` bans `9`;)
- non-Latin characters, underscores included

`Failure::ForbiddenText` provides the context for the rejection. Retry instructions append this context in an attempt to produce a better hint, but LLM may still fail at generating a hint that does not spoil the answer. This happens frequently with glosses containing lemmas. For example, the definitions for these words contain lemmas that reveal the word and can cause generated hints to reveal the word as well: `toed`, `unbar`, `user`, `weigh`. If retries fail, blind prompts may save these.

## Selection

Candidates at or above `ACCURACY_FLOOR` are ranked by `ease`. If none qualify, the highest-accuracy candidate wins. Fallbacks then try the definition if it validates, the first candidate, and finally the raw definition unchecked. The unchecked fallback may reveal the answer, but all prompts failing is very rare.

Multiple definitions are passed to generation together, not generated separately. The joined definition is also used for judging and reporting.

## Known limitations

- OEWN does not provide reliable sense commonness/frequency ordering. `tagsense_cnt` is zero in the deployed export. There is no trustworthy open-source ordered-sense replacement available and decision model ranking of senses is an unfortunate concession which could be removed if OEWN adds ordering of senses by commonness.
- Decision-model sense ranking mitigates odd senses from being used in clue generation but does not always result in the most common sense being selected. It may confidently prefer a specialized or figurative sense over the common one for certain words.
- Batch runoffs return only comparable finalists.
- Multi-definition contexts are rare but can produce blended clues. Judging against the joined definition can penalize a correct single-sense clue. This is a bit experimental.
- Decision model scores in judging are flawed: `accurate` measures agreement with the selected definition rather than clue quality, and `ease` can favor definition restatement.
- Forbidden and answer-specific banned text lists are manually maintained.

## Diagnostic dump

From the repo root:

    just dev-backend -- dump-clues

Writes `/tmp/clue-candidates.csv` (every prompt attempt, scores, selection) and `/tmp/clue-prompts.csv` (prompt texts). The dump runs sense ranking and the clue pipeline for evaluation words; it is not the production word-selection path. `solver` in `dump.rs` is a promising judge.
