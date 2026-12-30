import { vi } from 'vitest';
import { GameState } from 'contexts/gmlwContext';
import { StatsResponse } from 'types/gmlwResults.types';

export const defaultGameState: GameState = {
	status: 'in_progress',
	statsData: null,
	boardState: [],
	attempts_remaining: 6,
	game_over: false,
	currentGuess: '',
	last_guess_status: null,
	correct_answer: null,
	activeLetterIndex: null,
	puzzle_date: null,
};

export const mockUseGMLW = (overrides: Partial<GameState> = {}) =>
	vi.fn<() => void>(() => ({ ...defaultGameState, ...overrides }));

export const mockStatsData: StatsResponse = {
	streak: 3,
	success_rate: 80,
	games_played: 10,
	games_solved: 8,
	average_attempts: 3.5,
	guess_distribution: { 1: 1, 2: 2, 3: 3, 4: 1, 5: 1, 6: 0 },
};
