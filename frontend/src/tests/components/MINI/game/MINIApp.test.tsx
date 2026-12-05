import { expect, test, describe, vi, beforeEach } from 'vitest';
import { render } from 'tests/utils/MINIRender';
import { userEvent } from 'vitest/browser';
import MINIApp from 'components/MINI/game/MINIApp';
import { submitMiniCrossword, saveMiniCrosswordProgress } from 'api/miniCrossword';
import type { MiniCrosswordSessionState } from 'types/miniCrossword.types';

vi.mock('components/MINI/game/miniStorage', () => ({
	getStoredElapsedSeconds: () => null,
	setStoredElapsedSeconds: () => {
		/* empty */
	},
	clearStoredElapsedSeconds: () => {
		/* empty */
	},
}));

beforeEach(() => {
	vi.mocked(submitMiniCrossword).mockResolvedValue({
		cells: [],
		game_over: true,
		all_correct: false, // Return incorrect so modal doesn't interfere
		puzzle_expired: false,
	});
	vi.mocked(saveMiniCrosswordProgress).mockResolvedValue(true);
});

describe('MINIApp', () => {
	beforeEach(() => {
		vi.clearAllMocks();

		vi.mocked(saveMiniCrosswordProgress).mockResolvedValue(true);
	});
	test('fires submit API exactly once when the board is completed', async () => {
		// Pre-fill 24 of 25 cells.
		// The first cell is left empty because that is where the active cursor
		// will naturally start on mount.
		const session: MiniCrosswordSessionState = {
			started_at: '2026-01-01T00:00:00Z',
			completed_at: null,
			time_taken_seconds: 50,
			current_grid: [
				['', 'A', 'A', 'A', 'A'], // First cell empty
				['B', 'B', 'B', 'B', 'B'],
				['C', 'C', 'C', 'C', 'C'],
				['D', 'D', 'D', 'D', 'D'],
				['E', 'E', 'E', 'E', 'E'],
			],
			status: 'in_progress',
		};

		await render(<MINIApp />, { session });

		// Type a single letter to fill the final empty cell and trigger completion
		await userEvent.keyboard('a');

		// Wait for the API call to happen
		await expect
			.poll(() => vi.mocked(submitMiniCrossword).mock.calls.length, {
				timeout: 2000,
			})
			.toBe(1);

		// Wait a bit longer to confirm no additional calls fire from re-renders
		await new Promise((resolve) => setTimeout(resolve, 500));
		expect(vi.mocked(submitMiniCrossword)).toHaveBeenCalledTimes(1);
	});

	test('fires submit API exactly once when board gets filled incorrectly', async () => {
		const session: MiniCrosswordSessionState = {
			started_at: '2026-01-01T00:00:00Z',
			completed_at: null,
			time_taken_seconds: 50,
			current_grid: [
				['', 'A', 'A', 'A', 'A'],
				['B', 'B', 'B', 'B', 'B'],
				['C', 'C', 'C', 'C', 'C'],
				['D', 'D', 'D', 'D', 'D'],
				['E', 'E', 'E', 'E', 'E'],
			],
			status: 'in_progress',
		};

		await render(<MINIApp />, { session });

		await userEvent.keyboard('z');

		await expect
			.poll(() => vi.mocked(submitMiniCrossword).mock.calls.length, {
				timeout: 2000,
			})
			.toBe(1);

		expect(vi.mocked(submitMiniCrossword)).toHaveBeenCalledTimes(1);
	});
});
