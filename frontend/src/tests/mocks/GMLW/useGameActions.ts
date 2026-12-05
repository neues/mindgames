import { vi } from 'vitest';

export const defaultGameActions = {
	handleGuessSubmit: vi.fn<() => Promise<void>>(),
	handleLetterInput: vi.fn<(letter: string) => void>(),
	handleBackspace: vi.fn<() => void>(),
	handleLetterReplace: vi.fn<(index: number, letter: string) => void>(),
};

export const mockUseGameActions = (overrides: Partial<typeof defaultGameActions> = {}) =>
	vi.fn<() => typeof defaultGameActions>(() => ({ ...defaultGameActions, ...overrides }));
