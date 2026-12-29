import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';
import { useRef } from 'react';
import { render } from 'tests/utils/GMLWRender';
import { type GameState, emptyGameState } from 'contexts/gmlwContext';
import Input from 'components/GMLW/game/Input';
import { mockUseGameActions } from 'tests/mocks/GMLW/useGameActions';
import { page, userEvent } from 'vitest/browser';

vi.mock('hooks/useGameActions');

const originalMatchMedia = window.matchMedia.bind(window);

// override `(pointer: coarse)` to simulate touch device. all other queries return browser's genuine result
const setPointerType = (coarse: boolean) => {
	vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
		const mql = originalMatchMedia(query);
		if (query === '(pointer: coarse)') {
			Object.defineProperty(mql, 'matches', { value: coarse, configurable: true });
		}
		return mql;
	});
};

const renderInput = async (overrides: Partial<GameState> = {}) => {
	const state = { ...emptyGameState, ...overrides };

	const Wrapper = () => {
		const inputRef = useRef<HTMLInputElement>(null);
		return <Input inputRef={inputRef} />;
	};

	return render(<Wrapper />, { initialState: state });
};

beforeEach(async () => {
	setPointerType(false);
	const { useGameActions } = await import('hooks/useGameActions');
	vi.mocked(useGameActions).mockImplementation(mockUseGameActions());
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('Input', () => {
	test('input is focused on mount', async () => {
		await renderInput();
		await expect.element(page.getByRole('textbox')).toHaveFocus();
	});

	test('letter keydown calls handleLetterInput', async () => {
		const handleLetterInput = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

		await renderInput();
		await userEvent.keyboard('a');

		expect(handleLetterInput).toHaveBeenCalledWith('A');
	});

	test('backspace keydown calls handleBackspace', async () => {
		const handleBackspace = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleBackspace }));

		await renderInput();
		await userEvent.keyboard('{Backspace}');

		expect(handleBackspace).toHaveBeenCalled();
	});

	test('enter keydown calls handleGuessSubmit', async () => {
		const handleGuessSubmit = vi.fn<() => Promise<void>>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleGuessSubmit }));

		await renderInput();
		await userEvent.keyboard('{Enter}');

		expect(handleGuessSubmit).toHaveBeenCalled();
	});

	test('typing with an active letter replaces that cell instead of appending', async () => {
		const handleLetterInput = vi.fn<() => void>();
		const handleLetterReplace = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(
			mockUseGameActions({ handleLetterInput, handleLetterReplace })
		);

		await renderInput({ activeLetterIndex: 0 });
		await userEvent.keyboard('a');

		expect(handleLetterReplace).toHaveBeenCalledWith(0, 'A');
		expect(handleLetterInput).not.toHaveBeenCalled();
	});

	test('backspace with an active letter calls handleBackspace', async () => {
		const handleBackspace = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleBackspace }));

		await renderInput({ activeLetterIndex: 0 });
		await userEvent.keyboard('{Backspace}');

		expect(handleBackspace).toHaveBeenCalled();
	});

	test('input is disabled when game is over', async () => {
		await renderInput({ game_over: true });
		await expect.element(page.getByRole('textbox')).toBeDisabled();
	});

	test('document keydown does not focus input when game is over', async () => {
		await renderInput({ game_over: true });
		await userEvent.click(document.body);

		await userEvent.keyboard('a');

		await expect.element(page.getByRole('textbox')).not.toHaveFocus();
	});

	test('document keydown focuses input on letter key', async () => {
		await renderInput();
		await userEvent.click(document.body);

		await userEvent.keyboard('a');

		await expect.element(page.getByRole('textbox')).toHaveFocus();
	});

	test('non-letter keys do not call handleLetterInput', async () => {
		const handleLetterInput = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

		await renderInput();
		await userEvent.keyboard('{Control}');
		await userEvent.keyboard('{ArrowLeft}');
		await userEvent.keyboard('{Shift}');

		expect(handleLetterInput).not.toHaveBeenCalled();
	});

	test('keydown registers after clicking elsewhere', async () => {
		const handleLetterInput = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

		await renderInput();
		await userEvent.click(document.body);
		await userEvent.keyboard('a');

		expect(handleLetterInput).toHaveBeenCalledWith('A');
	});

	test('letter keydown calls handleLetterInput exactly once per key press', async () => {
		const handleLetterInput = vi.fn<() => void>();
		const { useGameActions } = await import('hooks/useGameActions');
		vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

		await renderInput();
		await userEvent.keyboard('a');
		await userEvent.keyboard('b');

		expect(handleLetterInput).toHaveBeenCalledTimes(2);
		expect(handleLetterInput).toHaveBeenNthCalledWith(1, 'A');
		expect(handleLetterInput).toHaveBeenNthCalledWith(2, 'B');
	});

	describe('touch device', () => {
		beforeEach(() => {
			setPointerType(true);
		});

		test('input is not focused on mount', async () => {
			await renderInput();
			await expect.element(page.getByRole('textbox')).not.toHaveFocus();
		});

		test('hardware keyboard typing is still captured', async () => {
			const handleLetterInput = vi.fn<() => void>();
			const { useGameActions } = await import('hooks/useGameActions');
			vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

			await renderInput();
			await userEvent.keyboard('a');

			expect(handleLetterInput).toHaveBeenCalledWith('A');
		});

		test('typing does not focus the input', async () => {
			await renderInput();
			await userEvent.keyboard('a');

			await expect.element(page.getByRole('textbox')).not.toHaveFocus();
		});

		test('clicking elsewhere then typing does not focus the input', async () => {
			const handleLetterInput = vi.fn<() => void>();
			const { useGameActions } = await import('hooks/useGameActions');
			vi.mocked(useGameActions).mockImplementation(mockUseGameActions({ handleLetterInput }));

			await renderInput();
			await userEvent.click(document.body);
			await userEvent.keyboard('a');

			expect(handleLetterInput).toHaveBeenCalledWith('A');
			await expect.element(page.getByRole('textbox')).not.toHaveFocus();
		});
	});
});
