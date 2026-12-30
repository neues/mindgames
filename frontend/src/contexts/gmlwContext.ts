import { createContext, Dispatch, useContext } from 'react';
import { StatsResponse } from 'types/gmlwResults.types';

export interface EvaluatedGuess {
	value: string;
	evaluation: { letter: string; result: string }[];
}

export interface GameState {
	status: string;
	statsData: StatsResponse | null;
	boardState: EvaluatedGuess[];
	attempts_remaining: number;
	game_over: boolean;
	currentGuess: string;
	last_guess_status: string | null;
	correct_answer: string | null;
	activeLetterIndex: number | null;
	puzzle_date: string | null;
}

export type GameAction =
	| { type: 'guessUpdate'; guess: string }
	| {
			type: 'guessAccepted';
			status: string;
			evaluated_guess: EvaluatedGuess;
			attempts_remaining: number;
			game_over: boolean;
			guess_status: string;
			correct_answer: string | null;
	  }
	| { type: 'clearGuessStatus' }
	| { type: 'loadStats'; statsData: StatsResponse | null }
	| { type: 'resetGameState' }
	| { type: 'setActiveLetterIndex'; index: number | null };

export const GMLWContext = createContext<GameState | null>(null);
export const GMLWDispatchContext = createContext<Dispatch<GameAction> | null>(null);

export function useGMLW() {
	const state = useContext(GMLWContext);
	if (state === null) {
		throw new Error('GMLWContext has not been configured, its value is null');
	} else if (state === undefined) {
		throw new Error("You're attempting to access GMLWContext outside its provider");
	}
	return state;
}

export function useGMLWDispatch() {
	const dispatch = useContext(GMLWDispatchContext);
	if (dispatch === null) {
		throw new Error('GMLWDispatchContext has not been configured, its value is null');
	}
	return dispatch;
}

export function buildInitialGameState(params: {
	status: string;
	guesses: EvaluatedGuess[];
	attempts_remaining: number;
	game_over: boolean;
	correct_answer: string | null;
	puzzle_date: string | null;
}): GameState {
	return {
		statsData: null,
		status: params.status,
		boardState: params.guesses,
		attempts_remaining: params.attempts_remaining,
		game_over: params.game_over,
		currentGuess: '',
		last_guess_status: null,
		correct_answer: params.correct_answer,
		activeLetterIndex: null,
		puzzle_date: params.puzzle_date,
	};
}

export const emptyGameState: GameState = {
	statsData: null,
	status: 'in_progress',
	boardState: [],
	attempts_remaining: 6,
	game_over: false,
	currentGuess: '',
	last_guess_status: null,
	correct_answer: null,
	activeLetterIndex: null,
	puzzle_date: null,
};
