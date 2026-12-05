const TIMER_KEY_PREFIX = 'mini-timer:';

export const getStoredElapsedSeconds = (puzzleId: number): number | null => {
	try {
		const raw = localStorage.getItem(`${TIMER_KEY_PREFIX}${puzzleId}`);
		if (raw === null) return null;
		const parsed = Number(raw);
		return Number.isFinite(parsed) ? parsed : null;
	} catch {
		return null;
	}
};

export const setStoredElapsedSeconds = (puzzleId: number, seconds: number): void => {
	try {
		localStorage.setItem(`${TIMER_KEY_PREFIX}${puzzleId}`, String(seconds));
	} catch {
		/* localStorage unavailable (private mode, quota) — fail silently */
	}
};

export const clearStoredElapsedSeconds = (puzzleId: number): void => {
	try {
		localStorage.removeItem(`${TIMER_KEY_PREFIX}${puzzleId}`);
	} catch {
		/* noop */
	}
};
