import { expect, test, describe, vi, beforeEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'tests/utils/GMLWRender';
import { emptyGameState } from 'contexts/gmlwContext';
import Keyboard from 'components/GMLW/game/GMLWKeyboard';
import { mockUseGameActions } from 'tests/mocks/GMLW/useGameActions';

vi.mock('hooks/useGameActions');

beforeEach(async () => {
	const { useGameActions } = await import('hooks/useGameActions');
	vi.mocked(useGameActions).mockImplementation(mockUseGameActions());
});

const LETTERS = [
	'Q',
	'W',
	'E',
	'R',
	'T',
	'Y',
	'U',
	'I',
	'O',
	'P',
	'A',
	'S',
	'D',
	'F',
	'G',
	'H',
	'J',
	'K',
	'L',
	'Z',
	'X',
	'C',
	'V',
	'B',
	'N',
	'M',
	'⏎',
	'⇐',
];

describe('Keyboard', () => {
	test('renders all keys', async () => {
		const view = await render(<Keyboard />);

		for (const letter of LETTERS) {
			await expect.element(view.getByRole('button', { name: letter })).toBeVisible();
		}
	});

	test('letter button click calls handleLetterInput', async () => {
		const handleLetterInput = vi.fn<(letter: string) => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

		const view = await render(<Keyboard />);
		await userEvent.click(view.getByRole('button', { name: 'A' }));

		expect(handleLetterInput).toHaveBeenCalledWith('A');
	});

	test('backspace button click calls handleBackspace', async () => {
		const handleBackspace = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleBackspace }));

		const view = await render(<Keyboard />);
		await userEvent.click(view.getByRole('button', { name: '⇐' }));

		expect(handleBackspace).toHaveBeenCalled();
	});

	test('enter button click calls handleGuessSubmit', async () => {
		const handleGuessSubmit = vi.fn<() => Promise<void>>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleGuessSubmit }));

		const view = await render(<Keyboard />);
		await userEvent.click(view.getByRole('button', { name: '⏎' }));

		expect(handleGuessSubmit).toHaveBeenCalled();
	});

	test('letter buttons are disabled when currentGuess length is 5', async () => {
		const view = await render(<Keyboard />, {
			initialState: { ...emptyGameState, currentGuess: 'ABCDE' },
		});
		await expect.element(view.getByRole('button', { name: 'A' })).toBeDisabled();
		await expect.element(view.getByRole('button', { name: '⏎' })).toBeEnabled();
		await expect.element(view.getByRole('button', { name: '⇐' })).toBeEnabled();
	});

	test('letter buttons are disabled when game is over', async () => {
		const view = await render(<Keyboard />, {
			initialState: { ...emptyGameState, game_over: true, status: 'won' },
		});
		await expect.element(view.getByRole('button', { name: 'A' })).toBeDisabled();
		await expect.element(view.getByRole('button', { name: '⏎' })).toBeEnabled();
		await expect.element(view.getByRole('button', { name: '⇐' })).toBeEnabled();
	});
});
