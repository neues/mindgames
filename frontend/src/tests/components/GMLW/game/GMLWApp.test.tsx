import { expect, test, describe, vi, beforeEach } from 'vitest';
import { render } from 'tests/utils/GMLWRender';
import { page, userEvent } from 'vitest/browser';
import GMLWApp from 'components/GMLW/game/GMLWApp';
import { submitGuess, getStats } from 'api/gmlw';
import { BACKSPACE_SYMBOL } from 'components/shared/keyboard/Keyboard';

beforeEach(() => {
	vi.mocked(submitGuess).mockResolvedValue({
		user_id: '00000000-0000-0000-0000-000000000001',
		status: 'in_progress',
		evaluated_guess: { value: 'ABCDE', evaluation: [] },
		attempts_remaining: 5,
		game_over: false,
		guess_status: 'accepted',
		correct_answer: null,
	});
	vi.mocked(getStats).mockResolvedValue({ status: 'empty' });
});

describe('GMLWApp', () => {
	test('renders word board, input and keyboard', async () => {
		const view = await render(<GMLWApp />);
		await expect.element(view.getByTestId('word-board')).toBeVisible();
		await expect.element(view.getByTestId('keyboard')).toBeVisible();
		await expect.element(page.getByRole('textbox')).toBeVisible();
	});

	test('typing on physical keyboard updates the board', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abc');

		const board = view.getByTestId('word-board');
		await expect.element(board.getByText('A')).toBeVisible();
		await expect.element(board.getByText('B')).toBeVisible();
		await expect.element(board.getByText('C')).toBeVisible();
	});

	test('clicking on-screen keyboard updates the board', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.click(view.getByTestId('keyboard').getByRole('button', { name: 'A' }));
		await userEvent.click(view.getByTestId('keyboard').getByRole('button', { name: 'B' }));

		const board = view.getByTestId('word-board');
		await expect.element(board.getByText('A')).toBeVisible();
		await expect.element(board.getByText('B')).toBeVisible();
	});

	test('clicking active letter then on-screen keyboard replaces it', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abcde');

		const board = view.getByTestId('word-board');
		const activeRowLetters = board.getByRole('button');
		await userEvent.click(activeRowLetters.nth(1));
		await userEvent.click(view.getByTestId('keyboard').getByRole('button', { name: 'Z' }));

		await expect.element(board.getByText('Z')).toBeVisible();
		await expect.element(board.getByText('B')).not.toBeInTheDocument();
	});

	test('clicking active letter then typing replaces it', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abcde');

		const board = view.getByTestId('word-board');
		const activeRowLetters = board.getByRole('button');
		await userEvent.click(activeRowLetters.nth(2));
		await userEvent.keyboard('z');

		await expect.element(board.getByText('Z')).toBeVisible();
		await expect.element(board.getByText('C')).not.toBeInTheDocument();
	});

	test('clicking outside word board and keyboard clears active letter selection', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abcde');

		const board = view.getByTestId('word-board');
		const activeRowLetters = board.getByRole('button');
		await userEvent.click(activeRowLetters.nth(0));
		await userEvent.click(document.body);
		await userEvent.keyboard('z');

		await expect.element(board.getByText('A')).toBeVisible();
	});

	test('clicking same active letter twice deselects it', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abcde');

		const board = view.getByTestId('word-board');
		const activeRowLetters = board.getByRole('button');
		await userEvent.click(activeRowLetters.nth(0));
		await userEvent.click(activeRowLetters.nth(0));
		await userEvent.keyboard('z');

		await expect.element(board.getByText('A')).toBeVisible();
	});

	test('pressing backspace on physical keyboard clears active letter selection', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abcd');

		const board = view.getByTestId('word-board');
		const activeRowLetters = board.getByRole('button');

		await userEvent.click(activeRowLetters.nth(1));
		await userEvent.keyboard('{Backspace}');
		await userEvent.keyboard('z');

		await expect.element(board.getByText('Z')).toBeVisible();
		await expect.element(board.getByText('B')).toBeVisible();
	});

	test('pressing backspace on virtual keyboard clears active letter selection', async () => {
		const view = await render(<GMLWApp />);
		await userEvent.keyboard('abcd');

		const board = view.getByTestId('word-board');
		const activeRowLetters = board.getByRole('button');

		await userEvent.click(activeRowLetters.nth(1));
		await userEvent.click(
			view.getByTestId('keyboard').getByRole('button', { name: BACKSPACE_SYMBOL })
		);
		await userEvent.keyboard('z');

		await expect.element(board.getByText('Z')).toBeVisible();
		await expect.element(board.getByText('B')).toBeVisible();
	});
});
