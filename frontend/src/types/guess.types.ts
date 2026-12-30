import type { LetterResult } from './gmlwResults.types';

export interface LetterEvaluation {
	letter: string;
	result: LetterResult;
}

export interface EvaluatedGuess {
	value: string;
	evaluation: LetterEvaluation[];
}

export type GuessStatus =
	| 'accepted'
	| 'not_in_dictionary'
	| 'invalid_length'
	| 'already_guessed'
	| 'game_already_over'
	| 'puzzle_expired';

export interface GuessResponse {
	user_id: string;
	status: string;
	evaluated_guess: EvaluatedGuess;
	attempts_remaining: number;
	game_over: boolean;
	guess_status: GuessStatus;
	correct_answer: string | null;
}

export interface GameStateResponse {
	user_id: string;
	status: string;
	guesses: EvaluatedGuess[];
	attempts_remaining: number;
	game_over: boolean;
	correct_answer: string | null;
	puzzle_date: string;
}
