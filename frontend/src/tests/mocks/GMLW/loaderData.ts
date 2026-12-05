import { EvaluatedGuess } from 'contexts/gmlwContext';
import type { GuessResponse } from 'types/guess.types';

export const mockGameState = {
	user_id: '00000000-0000-0000-0000-000000000001',
	status: 'in_progress',
	guesses: [] as EvaluatedGuess[],
	attempts_remaining: 6,
	game_over: false,
	correct_answer: null,
	puzzle_date: null,
};

export const mockLoaderData = {
	status: 'ok' as const,
	data: mockGameState,
};

export const mockGuessResponse: GuessResponse = {
	user_id: '00000000-0000-0000-0000-000000000001',
	status: 'in_progress',
	evaluated_guess: { value: '', evaluation: [] },
	attempts_remaining: 6,
	game_over: false,
	guess_status: 'accepted',
	correct_answer: null,
};
