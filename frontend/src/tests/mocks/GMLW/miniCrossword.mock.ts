import { vi } from 'vitest';

export const getMiniCrosswordHints = vi.fn<() => void>();
export const submitMiniCrossword = vi.fn<() => void>();
export const getMiniResults = vi.fn<() => void>();
export const saveMiniCrosswordProgress = vi.fn<() => void>();
export const saveMiniCrosswordProgressBeacon = vi.fn<() => void>();
export const getMiniLeaderboard = vi.fn<() => void>();
