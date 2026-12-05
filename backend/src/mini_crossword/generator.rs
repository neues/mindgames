use crate::mini_crossword::types::{Cell, CrosswordGrid, Direction, PlacedWord};
use rand::seq::SliceRandom;
use rand::{RngExt, rngs::ThreadRng};
use sqlx::PgPool;
use std::collections::HashMap;

const MIN_POPULARITY: i32 = 45;
const MAX_ATTEMPTS: u32 = 10;
const MAX_ITERATIONS: u32 = 50_000_000;

// ============================================================================
// templates

#[derive(Debug, Clone)]
pub struct GridTemplate {
    pub name: &'static str,
    pub layout: &'static [&'static str],
}

impl GridTemplate {
    /// Parses the X/O layout into a bool grid: O = letter cell, X = gap.
    fn cells(&self) -> Vec<Vec<bool>> {
        self.layout
            .iter()
            .map(|row| row.chars().map(|c| c == 'O').collect())
            .collect()
    }
}

// these templates provide the correct distribution of 3-5 letter words for the dictionary, this ratio must be maintained:
// 6 3-letter words
// 22 4-letter words
// 40 5-letter words (8 too many)
#[rustfmt::skip]
pub fn get_templates() -> Vec<GridTemplate> {
    vec![
        // Template 1: Diagonal Corners (0x3, 4x4, 6x5)
        GridTemplate {
            name: "diagonal_corners_1",
            layout: &[
                "XOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOX",
            ],
        },
        // Template 2: Diagonal Corners (0x3, 4x4, 6x5)
        GridTemplate {
            name: "diagonal_corners_2",
            layout: &[
                "XOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOX",
            ],
        },
        // Template 3: Diagonal Corners (0x3, 4x4, 6x5)
        GridTemplate {
            name: "diagonal_corners_3",
            layout: &[
                "XOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOX",
            ],
        },
        // Template 4: Three Corners (2x3, 2x4, 6x5)
        GridTemplate {
            name: "three_corners",
            layout: &[
                "XOOOX",
                "OOOOO",
                "OOOOO",
                "OOOOO",
                "XOOOO",
            ],
        },
        // Template 5: Big Bottom (2x3, 4x4, 4x5)
        GridTemplate {
            name: "big_bottom_1",
            layout: &[
                "XOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOX",
                "OOOXX",
            ],
        },
        // Template 6: Big Bottom (2x3, 4x4, 4x5)
        GridTemplate {
            name: "big_bottom_2",
            layout: &[
                "XOOOO",
                "OOOOO",
                "OOOOO",
                "OOOOX",
                "OOOXX",
            ],
        },
		// Template 7: Seven Cross (2x7, 8x5)
        GridTemplate {
            name: "seven_cross",
            layout: &[
				"XXXOXXX",
                "XOOOOOX",
                "XOOOOOX",
                "OOOOOOO",
                "XOOOOOX",
                "XOOOOOX",
				"XXXOXXX"
            ],
        },
				// Template 8: Seven Grid (2x7, 8x5)
        GridTemplate {
            name: "seven_grid",
            layout: &[
				"XOXOXOX",
                "OOOOOOO",
                "XOXOXOX",
                "OOOOOOO",
                "XOXOXOX",
                "OOOOOOO",
				"XOXOXOX"
            ],
        },
    ]
}

pub fn select_template(templates: &[GridTemplate], rng: &mut ThreadRng) -> usize {
    rng.random_range(0..templates.len())
}

// ============================================================================
// SLOT EXTRACTION

#[derive(Debug, Clone)]
struct Slot {
    direction: Direction,
    start_row: usize,
    start_col: usize,
    length: usize,
    cells: Vec<(usize, usize)>,
}

fn extract_slots(template: &GridTemplate) -> Vec<Slot> {
    let grid = template.cells();
    let rows = grid.len();
    let cols = grid.first().map_or(0, Vec::len);
    let mut slots = Vec::new();

    // Across slots
    for (row, cells) in grid.iter().enumerate() {
        let mut col = 0;
        while col < cols {
            if grid[row][col] {
                let start_col = col;
                while col < cols && cells[col] {
                    col += 1;
                }
                let length = col - start_col;
                if length >= 2 {
                    let cells: Vec<(usize, usize)> = (start_col..col).map(|c| (row, c)).collect();
                    slots.push(Slot {
                        direction: Direction::Across,
                        start_row: row,
                        start_col,
                        length,
                        cells,
                    });
                }
            } else {
                col += 1;
            }
        }
    }

    // Down slots
    // Column-major scan: `col` selects the column, `row` advances as a run-length cursor
    #[allow(clippy::needless_range_loop)]
    for col in 0..cols {
        let mut row = 0;
        while row < rows {
            if grid[row][col] {
                let start_row = row;
                while row < rows && grid[row][col] {
                    row += 1;
                }
                let length = row - start_row;
                if length >= 2 {
                    let cells: Vec<(usize, usize)> = (start_row..row).map(|r| (r, col)).collect();
                    slots.push(Slot {
                        direction: Direction::Down,
                        start_row,
                        start_col: col,
                        length,
                        cells,
                    });
                }
            } else {
                row += 1;
            }
        }
    }

    slots
}

// ============================================================================
// SOLVER STATE & CONTEXT

type Pattern = Vec<u8>; // 0 = empty, 1..=26 = 'a'..='z'

#[derive(Clone)]
struct GridState {
    grid: Vec<Vec<Option<char>>>,
    slots_filled: Vec<bool>,
}

impl GridState {
    fn new(slot_count: usize, rows: usize, cols: usize) -> Self {
        Self {
            grid: vec![vec![None; cols]; rows],
            slots_filled: vec![false; slot_count],
        }
    }

    fn is_complete(&self) -> bool {
        self.slots_filled.iter().all(|&b| b)
    }

    fn slot_pattern(&self, slot: &Slot) -> Pattern {
        slot.cells
            .iter()
            .map(|&(r, c)| self.grid[r][c].map_or(0, |ch| (ch as u8) - b'a' + 1))
            .collect()
    }
}

struct SolveContext<'a> {
    words_by_length: &'a HashMap<usize, Vec<String>>,
    slots: &'a [Slot],
    cache: &'a mut HashMap<(usize, Pattern), Vec<usize>>,
    used_by_length: &'a mut HashMap<usize, Vec<bool>>,
    rng: &'a mut ThreadRng,
    iterations: &'a mut u32,
    max_iterations: u32,
}

// ============================================================================
// SOLVER LOGIC

fn compute_candidates_for_slot(words: &[String], pattern: &Pattern) -> Vec<usize> {
    words
        .iter()
        .enumerate()
        .filter(|(_, word)| {
            word.len() == pattern.len()
                && word
                    .bytes()
                    .zip(pattern.iter())
                    .all(|(c, &p)| p == 0 || p == (c - b'a' + 1))
        })
        .map(|(i, _)| i)
        .collect()
}

fn select_slot(state: &GridState, ctx: &mut SolveContext) -> Option<usize> {
    let mut best: Option<(usize, usize)> = None;

    for (i, slot) in ctx.slots.iter().enumerate() {
        if state.slots_filled[i] {
            continue;
        }

        let pattern = state.slot_pattern(slot);
        let cache_key = (i, pattern.clone());

        let candidates = ctx.cache.entry(cache_key).or_insert_with(|| {
            let words = &ctx.words_by_length[&slot.length];
            compute_candidates_for_slot(words, &pattern)
        });

        if candidates.is_empty() {
            return None;
        }

        let used_vec = &ctx.used_by_length[&slot.length];
        let has_available = candidates.iter().any(|&idx| !used_vec[idx]);
        if !has_available {
            return None;
        }

        let count = candidates.len();
        if best.is_none_or(|(b, _)| count < b) {
            best = Some((count, i));
        }
    }

    best.map(|(_, idx)| idx)
}

#[derive(Debug, PartialEq)]
enum SolveResult {
    Solved,
    Exhausted,
    Timeout,
}

fn solve(state: &mut GridState, ctx: &mut SolveContext) -> SolveResult {
    *ctx.iterations += 1;
    if *ctx.iterations > ctx.max_iterations {
        return SolveResult::Timeout;
    }

    if state.is_complete() {
        return SolveResult::Solved;
    }

    let Some(slot_idx) = select_slot(state, ctx) else {
        return SolveResult::Exhausted;
    };

    let slot = &ctx.slots[slot_idx];
    let pattern = state.slot_pattern(slot);
    let cache_key = (slot_idx, pattern.clone());

    let candidates = ctx
        .cache
        .entry(cache_key)
        .or_insert_with(|| {
            let words = &ctx.words_by_length[&slot.length];
            compute_candidates_for_slot(words, &pattern)
        })
        .clone();

    let used_vec = &ctx.used_by_length[&slot.length];
    let mut available: Vec<usize> = candidates.into_iter().filter(|&i| !used_vec[i]).collect();

    available.shuffle(ctx.rng);

    let words = &ctx.words_by_length[&slot.length];

    for &word_idx in &available {
        let mut next_state = state.clone();
        let word = &words[word_idx];

        for (pos, &(r, c)) in slot.cells.iter().enumerate() {
            next_state.grid[r][c] = Some(word.chars().nth(pos).unwrap());
        }
        next_state.slots_filled[slot_idx] = true;

        ctx.used_by_length.get_mut(&slot.length).unwrap()[word_idx] = true;

        match solve(&mut next_state, ctx) {
            SolveResult::Solved => {
                *state = next_state;
                return SolveResult::Solved;
            }
            SolveResult::Timeout => return SolveResult::Timeout,
            SolveResult::Exhausted => {}
        }

        ctx.used_by_length.get_mut(&slot.length).unwrap()[word_idx] = false;
    }

    SolveResult::Exhausted
}

// ============================================================================
// GENERATION ENTRYPOINT

fn required_lengths(templates: &[GridTemplate]) -> Vec<i32> {
    let mut needed_lengths: Vec<i32> = Vec::new();
    for template in templates {
        for slot in extract_slots(template) {
            // Slot length is bounded by GRID_SIZE, so this cannot truncate.
            let len = i32::try_from(slot.length).expect("slot length exceeds i32");
            if !needed_lengths.contains(&len) {
                needed_lengths.push(len);
            }
        }
    }
    needed_lengths.sort_unstable();
    needed_lengths
}

fn index_candidates(
    candidates: &[WordWithDef],
) -> (HashMap<usize, Vec<String>>, HashMap<String, String>) {
    let mut words_by_length: HashMap<usize, Vec<String>> = HashMap::new();
    let mut defs_map: HashMap<String, String> = HashMap::new();

    for c in candidates {
        let len = c.word.len();
        words_by_length.entry(len).or_default().push(c.word.clone());

        let top_def = c.definitions.first().cloned().unwrap_or_default();
        defs_map.insert(c.word.to_uppercase(), top_def);
    }

    (words_by_length, defs_map)
}

fn build_grid(
    template: &GridTemplate,
    slots: &[Slot],
    state: &GridState,
    defs_map: &HashMap<String, String>,
) -> CrosswordGrid {
    let layout = template.cells();
    let rows = layout.len();
    let cols = layout.first().map_or(0, Vec::len);
    let mut crossword = CrosswordGrid::new(rows, cols);

    // 1. Mark gaps
    for row in 0..rows {
        for col in 0..cols {
            if !layout[row][col] {
                crossword.cells[row][col] = Cell::Gap;
            }
        }
    }

    // 2. Place solved words
    for (i, slot) in slots.iter().enumerate() {
        if state.slots_filled[i] {
            let word: String = slot
                .cells
                .iter()
                .map(|&(r, c)| state.grid[r][c].unwrap())
                .collect();

            let def = defs_map
                .get(&word.to_uppercase())
                .cloned()
                .unwrap_or_else(|| "Unknown definition".to_string());

            match slot.direction {
                Direction::Across => {
                    place_across(&mut crossword, &word, slot.start_row, slot.start_col, &def);
                }
                Direction::Down => {
                    place_down(&mut crossword, &word, slot.start_col, slot.start_row, &def);
                }
            }
        }
    }

    crossword
}

fn collect_used_words(ctx: &SolveContext) -> Vec<String> {
    let mut used_words: Vec<String> = Vec::new();
    for (len, used_vec) in ctx.used_by_length.iter() {
        let words = ctx.words_by_length.get(len).unwrap();
        for (i, &is_used) in used_vec.iter().enumerate() {
            if is_used {
                used_words.push(words[i].clone());
            }
        }
    }
    used_words
}

/// Runs the solve loop. Blocking and CPU-bound; call from `spawn_blocking`.
fn solve_crossword(
    templates: &[GridTemplate],
    words_by_length: &HashMap<usize, Vec<String>>,
    defs_map: &HashMap<String, String>,
) -> Option<(CrosswordGrid, Vec<String>)> {
    let mut rng = rand::rng();

    let mut tried: Vec<usize> = Vec::new();
    while tried.len() < templates.len() {
        let template_idx = select_template(templates, &mut rng);
        if tried.contains(&template_idx) {
            continue;
        }
        tried.push(template_idx);

        let template = &templates[template_idx];
        let slots = extract_slots(template);
        let layout = template.cells();
        let rows = layout.len();
        let cols = layout.first().map_or(0, Vec::len);

        tracing::info!(
            "generator: selected template '{}' with {} slots",
            template.name,
            slots.len()
        );

        for attempt in 0..MAX_ATTEMPTS {
            let mut state = GridState::new(slots.len(), rows, cols);
            let mut cache: HashMap<(usize, Pattern), Vec<usize>> = HashMap::new();

            // Shuffle words per length
            let mut shuffled_words: HashMap<usize, Vec<String>> = HashMap::new();
            for (&len, words) in words_by_length {
                let mut w = words.clone();
                w.shuffle(&mut rng);
                shuffled_words.insert(len, w);
            }

            // Initialize used tracking per length
            let mut used_by_length: HashMap<usize, Vec<bool>> = HashMap::new();
            for (&len, words) in &shuffled_words {
                used_by_length.insert(len, vec![false; words.len()]);
            }

            let mut iterations = 0;
            let mut ctx = SolveContext {
                words_by_length: &shuffled_words,
                slots: &slots,
                cache: &mut cache,
                used_by_length: &mut used_by_length,
                rng: &mut rng,
                iterations: &mut iterations,
                max_iterations: MAX_ITERATIONS,
            };

            match solve(&mut state, &mut ctx) {
                SolveResult::Solved => {
                    let crossword = build_grid(template, &slots, &state, defs_map);
                    let used_words = collect_used_words(&ctx);

                    tracing::info!(
                        "generator: solved template '{}' on attempt {} after {} iterations",
                        template.name,
                        attempt + 1,
                        iterations
                    );
                    return Some((crossword, used_words));
                }
                SolveResult::Exhausted => {
                    tracing::warn!(
                        "Attempt {} exhausted after {} iterations on template '{}' - no solution possible",
                        attempt + 1,
                        iterations,
                        template.name
                    );
                    break;
                }
                SolveResult::Timeout => {
                    tracing::warn!(
                        "Attempt {} timed out after {} iterations on template '{}', retrying...",
                        attempt + 1,
                        iterations,
                        template.name
                    );
                }
            }
        }
    }
    None
}

pub async fn generate_crossword(pool: &PgPool) -> Option<CrosswordGrid> {
    let templates = get_templates();
    let needed_lengths = required_lengths(&templates);

    let candidates = match fetch_crossword_candidates(pool, &needed_lengths, MIN_POPULARITY).await {
        Ok(c) => c,
        Err(e) => {
            tracing::error!("generator: failed to fetch words: {:?}", e);
            return None;
        }
    };

    tracing::info!(
        "generator: loaded {} words across lengths {:?}",
        candidates.len(),
        needed_lengths
    );

    let (words_by_length, defs_map) = index_candidates(&candidates);

    let result = tokio::task::spawn_blocking(move || {
        solve_crossword(&templates, &words_by_length, &defs_map)
    })
    .await
    .ok()
    .flatten();

    if let Some((crossword, used_words)) = result {
        if let Err(e) = update_words_last_used(pool, &used_words).await {
            tracing::error!("generator: failed to update last_used_date: {:?}", e);
        }
        Some(crossword)
    } else {
        tracing::warn!("generator: no solution found after all attempts");
        None
    }
}

// ============================================================================
// DB & HELPER FUNCTIONS

struct WordWithDef {
    word: String,
    definitions: Vec<String>,
}

async fn fetch_crossword_candidates(
    pool: &PgPool,
    lengths: &[i32],
    min_popularity: i32,
) -> Result<Vec<WordWithDef>, sqlx::Error> {
    sqlx::query_file_as!(
        WordWithDef,
        "queries/mini_crossword/get_crossword_candidates.sql",
        lengths,
        min_popularity
    )
    .fetch_all(pool)
    .await
}

async fn update_words_last_used(pool: &PgPool, words: &[String]) -> Result<(), sqlx::Error> {
    sqlx::query_file!("queries/mini_crossword/update_words_last_used.sql", words)
        .execute(pool)
        .await?;
    Ok(())
}

fn place_across(
    grid: &mut CrosswordGrid,
    word: &str,
    row: usize,
    start_col: usize,
    definition: &str,
) {
    for (i, ch) in word.chars().enumerate() {
        let col = start_col + i;
        grid.cells[row][col] = Cell::Letter(ch);
    }
    grid.placed_words.push(PlacedWord {
        word: word.to_string(),
        definition: definition.to_string(),
        start_row: row,
        start_col,
        direction: Direction::Across,
    });
}

fn place_down(
    grid: &mut CrosswordGrid,
    word: &str,
    col: usize,
    start_row: usize,
    definition: &str,
) {
    for (i, ch) in word.chars().enumerate() {
        let row = start_row + i;
        grid.cells[row][col] = Cell::Letter(ch);
    }
    grid.placed_words.push(PlacedWord {
        word: word.to_string(),
        definition: definition.to_string(),
        start_row,
        start_col: col,
        direction: Direction::Down,
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    // extract_slots
    #[test]
    fn extract_slots_finds_across_slot() {
        let template = GridTemplate {
            name: "test",
            layout: &["OOOXX", "XXXXX", "XXXXX", "XXXXX", "XXXXX"],
        };
        let slots = extract_slots(&template);
        assert_eq!(slots.len(), 1);
        assert_eq!(slots[0].direction, Direction::Across);
        assert_eq!(slots[0].length, 3);
    }

    #[test]
    fn extract_slots_finds_down_slot() {
        let template = GridTemplate {
            name: "test",
            layout: &["OXXXX", "OXXXX", "OXXXX", "XXXXX", "XXXXX"],
        };
        let slots = extract_slots(&template);
        assert_eq!(slots.len(), 1);
        assert_eq!(slots[0].direction, Direction::Down);
        assert_eq!(slots[0].length, 3);
    }

    // required_lengths
    #[test]
    fn required_lengths_dedupes() {
        let templates = vec![GridTemplate {
            name: "test",
            layout: &["OOOXX", "OOOOX", "XXXXX", "XXXXX", "XXXXX"],
        }];
        let lengths = required_lengths(&templates);
        // Should have 3 and 4, deduplicated
        assert!(lengths.contains(&3));
        assert!(lengths.contains(&4));
        assert_eq!(
            lengths.len(),
            lengths
                .iter()
                .copied()
                .collect::<std::collections::HashSet<_>>()
                .len()
        );
    }

    // build_grid
    #[test]
    fn build_grid_marks_gaps() {
        let template = GridTemplate {
            name: "test",
            layout: &["XOXXX", "XXXXX", "XXXXX", "XXXXX", "XXXXX"],
        };
        let slots = extract_slots(&template);
        let state = GridState::new(slots.len(), 5, 5);
        let defs_map = HashMap::new();
        let grid = build_grid(&template, &slots, &state, &defs_map);
        assert_eq!(grid.cells[0][0], Cell::Gap);
        assert_eq!(grid.cells[0][2], Cell::Gap);
    }
}
