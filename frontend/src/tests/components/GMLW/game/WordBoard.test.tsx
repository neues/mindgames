import { expect, test, describe } from 'vitest';
import { render } from 'tests/utils/GMLWRender';
import { emptyGameState } from 'contexts/gmlwContext';
import WordBoard from 'components/GMLW/game/WordBoard';

describe('WordBoard', () => {
	test('renders 6 rows on initial state', async () => {
		const view = await render(<WordBoard />);
		const rows = view.getByTestId('word-board-guess-row').elements();
		expect(rows).toHaveLength(6);
	});

	test('renders current guess in active row', async () => {
		const view = await render(<WordBoard />, {
			initialState: { ...emptyGameState, currentGuess: 'HEL' },
		});
		await expect.element(view.getByText('H')).toBeVisible();
		await expect.element(view.getByText('E')).toBeVisible();
		await expect.element(view.getByText('L')).toBeVisible();
	});

	test('renders completed guess with evaluation', async () => {
		const view = await render(<WordBoard />, {
			initialState: {
				...emptyGameState,
				boardState: [
					{
						value: 'HELLO',
						evaluation: [
							{ letter: 'H', result: 'correct' },
							{ letter: 'E', result: 'present' },
							{ letter: 'L', result: 'absent' },
							{ letter: 'L', result: 'absent' },
							{ letter: 'O', result: 'correct' },
						],
					},
				],
			},
		});
		await expect.element(view.getByText('H')).toBeVisible();
		await expect.element(view.getByText('O')).toBeVisible();
	});

	test('renders correct number of empty rows after guesses', async () => {
		const view = await render(<WordBoard />, {
			initialState: {
				...emptyGameState,
				boardState: [
					{
						value: 'HELLO',
						evaluation: [
							{ letter: 'H', result: 'correct' },
							{ letter: 'E', result: 'present' },
							{ letter: 'L', result: 'absent' },
							{ letter: 'L', result: 'absent' },
							{ letter: 'O', result: 'correct' },
						],
					},
				],
			},
		});
		const rows = view.getByTestId('word-board-guess-row').elements();
		expect(rows).toHaveLength(6);
	});

	test('fills partial current guess with empty cells', async () => {
		const view = await render(<WordBoard />, {
			initialState: { ...emptyGameState, currentGuess: 'AB' },
		});
		await expect.element(view.getByText('A')).toBeVisible();
		await expect.element(view.getByText('B')).toBeVisible();
	});
});
