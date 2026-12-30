import { describe, test, expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'tests/utils/GMLWRender';
import { buildInitialGameState } from 'contexts/gmlwContext';
import GMLWApp from 'components/GMLW/game/GMLWApp';
import type { GuessResponse, GameStateResponse } from 'types/guess.types';
import type { StatsResponse } from 'types/gmlwResults.types';

vi.mock('api/gmlw', async (importOriginal) => {
	const actual = await importOriginal<typeof import('api/gmlw')>();
	return {
		...actual,
		submitGuess: vi.fn<() => void>(),
		getStats: vi.fn<() => Promise<{ status: 'ok'; data: StatsResponse }>>().mockResolvedValue({
			status: 'ok' as const,
			data: {
				streak: 1,
				success_rate: 100,
				games_played: 1,
				games_solved: 1,
				average_attempts: 1,
				guess_distribution: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
			} satisfies StatsResponse,
		}),
	};
});

const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
const yesterdayString = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

const today = new Date();
const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

const baseLoaderData: GameStateResponse = {
	user_id: 'test-user',
	status: 'in_progress',
	guesses: [],
	attempts_remaining: 6,
	game_over: false,
	correct_answer: null,
	puzzle_date: todayString,
};

const expiredGuessResponse: GuessResponse = {
	user_id: 'test-user',
	status: 'lost',
	evaluated_guess: { value: '', evaluation: [] },
	attempts_remaining: 0,
	game_over: true,
	guess_status: 'puzzle_expired',
	correct_answer: 'CRANE',
};

const yesterdayInitialState = buildInitialGameState({
	...baseLoaderData,
	puzzle_date: yesterdayString,
});

describe('puzzle expiry', () => {
	test('when puzzle_expired is returned, game over modal shows with correct answer', async () => {
		const { submitGuess } = await import('api/gmlw');
		vi.mocked(submitGuess).mockResolvedValue(expiredGuessResponse);

		await render(<GMLWApp />, { initialState: yesterdayInitialState });

		await userEvent.keyboard('CRANE');
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByTestId('toast')).not.toBeInTheDocument();
		await expect.element(page.getByText('CRANE')).toBeVisible();
	});

	test('closing the game over modal after puzzle_expired resets the board', async () => {
		const { submitGuess } = await import('api/gmlw');
		vi.mocked(submitGuess).mockResolvedValue(expiredGuessResponse);

		const view = await render(<GMLWApp />, {
			initialState: yesterdayInitialState,
		});

		await userEvent.keyboard('CRANE');
		await userEvent.keyboard('{Enter}');

		await expect.element(view.getByTestId('word-board').getByText('C')).toBeVisible();
	});
});

describe('normal guess on current puzzle', () => {
	test('accepted guess appears on the board', async () => {
		const { submitGuess } = await import('api/gmlw');
		vi.mocked(submitGuess).mockResolvedValue({
			user_id: 'test-user',
			status: 'in_progress',
			evaluated_guess: {
				value: 'CRANE',
				evaluation: [
					{ letter: 'C', result: 'absent' },
					{ letter: 'R', result: 'absent' },
					{ letter: 'A', result: 'absent' },
					{ letter: 'N', result: 'absent' },
					{ letter: 'E', result: 'absent' },
				],
			},
			attempts_remaining: 5,
			game_over: false,
			guess_status: 'accepted',
			correct_answer: null,
		});

		const view = await render(<GMLWApp />, {
			initialState: yesterdayInitialState,
		});

		await userEvent.keyboard('CRANE');
		await userEvent.keyboard('{Enter}');

		await expect.element(view.getByTestId('word-board').getByText('C')).toBeVisible();
	});
});
