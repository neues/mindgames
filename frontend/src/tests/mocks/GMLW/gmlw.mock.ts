import { vi } from 'vitest';

export const getGameState = vi.fn<() => void>();
export const submitGuess = vi.fn<() => void>();
export const getResults = vi.fn<() => void>();
export const getStats = vi.fn<() => void>();
export const getLeaderboard = vi.fn<() => void>();
export const devResetGame = vi.fn<() => void>();
