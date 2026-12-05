use crate::gmlw::types::{LetterEvaluation, LetterResult};
use std::collections::HashSet;
use std::sync::OnceLock;

pub const WORD_LENGTH: usize = 5;
pub const MAX_TRIES: i32 = 6;

const GMLW_WORDS: &str = include_str!("../../data/gmlw-answers.txt");
const GMLW_ALLOWED_GUESSES: &str = include_str!("../../data/gmlw-allowed-guesses.txt");

struct Dictionary {
    answers: Vec<String>,
    answer_set: HashSet<String>,
    allowed_set: HashSet<String>,
}

static DICTIONARY: OnceLock<Dictionary> = OnceLock::new();

fn build_list(raw: &str) -> Vec<String> {
    raw.split('\n')
        .map(sanitize_word)
        .filter(|line| line.len() == WORD_LENGTH)
        .collect()
}

fn dictionary() -> &'static Dictionary {
    DICTIONARY.get_or_init(|| {
        let answers = build_list(GMLW_WORDS);
        let answer_set = answers.iter().cloned().collect();
        let allowed_set = build_list(GMLW_ALLOWED_GUESSES).into_iter().collect();
        Dictionary {
            answers,
            answer_set,
            allowed_set,
        }
    })
}

pub fn is_valid_guess(word: &str) -> bool {
    let dict = dictionary();
    dict.answer_set.contains(word) || dict.allowed_set.contains(word)
}

pub fn words_list() -> &'static [String] {
    &dictionary().answers
}

pub fn sanitize_word(word: &str) -> String {
    word.trim()
        .to_uppercase()
        .chars()
        .filter(char::is_ascii_alphabetic)
        .collect()
}

pub fn evaluate_guess(guess: &str, target: &str) -> Vec<LetterEvaluation> {
    let guess_chars: Vec<char> = guess.chars().collect();
    let target_chars: Vec<char> = target.chars().collect();
    let mut result = vec![
        LetterEvaluation {
            letter: ' ',
            result: LetterResult::Absent,
        };
        guess_chars.len()
    ];

    let mut target_char_counts = std::collections::HashMap::new();
    for c in &target_chars {
        *target_char_counts.entry(*c).or_insert(0) += 1;
    }

    // First pass: mark correct positions
    for (i, &guess_char) in guess_chars.iter().enumerate() {
        if guess_char == target_chars[i] {
            result[i] = LetterEvaluation {
                letter: guess_char,
                result: LetterResult::Correct,
            };
            *target_char_counts.get_mut(&guess_char).unwrap() -= 1;
        }
    }

    // Second pass: mark present and absent letters
    for (i, &guess_char) in guess_chars.iter().enumerate() {
        if result[i].result == LetterResult::Correct {
            continue;
        }

        result[i] = match target_char_counts.get_mut(&guess_char) {
            Some(count) if *count > 0 => {
                *count -= 1;
                LetterEvaluation {
                    letter: guess_char,
                    result: LetterResult::Present,
                }
            }
            _ => LetterEvaluation {
                letter: guess_char,
                result: LetterResult::Absent,
            },
        };
    }

    result
}

#[cfg(test)]
mod tests {
    use super::*;

    fn results(evals: &[LetterEvaluation]) -> Vec<LetterResult> {
        evals.iter().map(|e| e.result.clone()).collect()
    }

    #[test]
    fn all_correct() {
        let eval = evaluate_guess("CRANE", "CRANE");
        assert!(eval.iter().all(|e| e.result == LetterResult::Correct));
    }

    #[test]
    fn all_absent() {
        let eval = evaluate_guess("ZZZZZ", "CRANE");
        assert!(eval.iter().all(|e| e.result == LetterResult::Absent));
    }

    #[test]
    fn duplicate_letter_only_one_present() {
        // Target has one R; guess has two Rs
        // First R is absent (position mismatch), second R should be present not both present
        let eval = evaluate_guess("RURAL", "CRIME");
        let r = results(&eval);
        let present_count = r.iter().filter(|&x| *x == LetterResult::Present).count();
        assert_eq!(present_count, 1);
    }

    #[test]
    fn answer_word_is_valid_guess() {
        assert!(
            is_valid_guess("NORTH"),
            "words in gmlw-answers.txt should be valid guesses"
        );
    }

    #[test]
    fn allowed_guess_word_is_valid_guess() {
        assert!(
            is_valid_guess("NOTES"),
            "words in gmlw-allowed-guesses.txt should be valid guesses"
        );
    }

    #[test]
    fn invalid_word_is_not_valid_guess() {
        assert!(
            !is_valid_guess("ZZZZZ"),
            "words not in either list should not be valid guesses"
        );
    }

    #[test]
    fn repeated_letter_in_target_both_in_guess_one_correct() {
        let eval = evaluate_guess("LIGHT", "LLAMA");
        let r = results(&eval);
        assert_eq!(r[0], LetterResult::Correct);
        // The second L in LLAMA should not make another L "present"
        let present_count = r.iter().filter(|&x| *x == LetterResult::Present).count();
        assert_eq!(present_count, 0);
    }

    #[test]
    fn repeated_letter_in_target_both_in_guess_one_correct_one_present() {
        // First L: Correct, second L: Present
        let eval = evaluate_guess("LILAC", "LLAMA");
        let r = results(&eval);
        assert_eq!(r[0], LetterResult::Correct);
        assert_eq!(r[2], LetterResult::Present);
    }
}
