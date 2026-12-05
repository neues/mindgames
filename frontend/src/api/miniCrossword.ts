import { apiFetch } from './isomorphicFetch';
import { fetchResult, type ApiResult } from './apiResult';
import type {
	CrosswordResponse,
	CrosswordSubmitResponse,
	SubmitCrosswordRequest,
} from 'types/miniCrossword.types';
import type {
	MiniResultsResponse,
	MiniLeaderboardResponse,
	MiniWeeklyPlayerTime,
} from 'types/miniResults.types';

export const getMiniCrosswordHints = (): Promise<ApiResult<CrosswordResponse>> =>
	fetchResult(() => apiFetch('/mini_crossword/game-state', { method: 'GET' }));

export const saveMiniCrosswordProgress = async (
	grid: string[][],
	timeTakenSeconds: number,
	puzzleId: number
): Promise<boolean> => {
	try {
		const response = await apiFetch('/mini_crossword/session', {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				grid,
				time_taken_seconds: timeTakenSeconds,
				puzzle_id: puzzleId,
			}),
		});
		return response.ok;
	} catch (error) {
		// oxlint-disable-next-line no-console
		console.error(error);
		return false;
	}
};

export const saveMiniCrosswordProgressBeacon = (
	grid: string[][],
	timeTakenSeconds: number,
	puzzleId: number
): boolean => {
	const payload = JSON.stringify({
		grid,
		time_taken_seconds: timeTakenSeconds,
		puzzle_id: puzzleId,
	});
	return navigator.sendBeacon(
		'/api/mini_crossword/session',
		new Blob([payload], { type: 'application/json' })
	);
};

export const submitMiniCrossword = async (
	grid: string[][],
	gameDate: string,
	timeTakenSeconds: number
): Promise<CrosswordSubmitResponse | null> => {
	try {
		const payload: SubmitCrosswordRequest = {
			grid,
			game_date: gameDate,
			time_taken_seconds: timeTakenSeconds,
		};

		const response = await apiFetch('/mini_crossword', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			throw new Error(`Response.status: ${response.status}`);
		}

		return (await response.json()) as CrosswordSubmitResponse;
	} catch (error) {
		// oxlint-disable-next-line no-console
		console.error(error);
		return null;
	}
};

export const getMiniResults = async (): Promise<ApiResult<MiniResultsResponse>> => {
	const result = await fetchResult<MiniResultsResponse>(() =>
		apiFetch('/mini_crossword/results', { method: 'GET' })
	);

	if (result.status === 'ok' && import.meta.env.VITE_MOCK_RESULTS === 'true') {
		const { mockMiniResults } = await import('../tests/mocks/mini/mockResults');
		const { mergeMiniResultsMock } = await import('../utils/miniUtils');
		return {
			status: 'ok',
			data: mergeMiniResultsMock(result.data, mockMiniResults),
		};
	}

	return result;
};

export const getMiniLeaderboard = async (): Promise<ApiResult<MiniLeaderboardResponse>> => {
	const result = await fetchResult<MiniLeaderboardResponse>(() =>
		apiFetch('/mini_crossword/leaderboard', { method: 'GET' })
	);

	if (result.status === 'ok' && import.meta.env.VITE_MOCK_RESULTS === 'true') {
		const { mockMiniLeaderboard } = (await import('../tests/mocks/mini/mockLeaderboard')) as {
			mockMiniLeaderboard: MiniLeaderboardResponse;
		};

		const data = result.data;
		const weekStart = new Date(data.week_start);

		const realDaysCount =
			data.current_week[0]?.daily_times.length ??
			Math.max(1, Math.floor((new Date().getTime() - weekStart.getTime()) / 86400000) + 1);

		const mockCurrentWeek: MiniWeeklyPlayerTime[] = mockMiniLeaderboard.current_week.map(
			(player) => ({
				...player,
				daily_times: player.daily_times.slice(0, realDaysCount).map((dt, j) => ({
					...dt,
					date: new Date(weekStart.getTime() + j * 86400000).toISOString().split('T')[0],
				})),
			})
		);

		const prevWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
		const mockPreviousWeek: MiniWeeklyPlayerTime[] = mockMiniLeaderboard.previous_week.map(
			(player) => ({
				...player,
				daily_times: player.daily_times.map((dt, j) => ({
					...dt,
					date: new Date(prevWeekStart.getTime() + j * 86400000).toISOString().split('T')[0],
				})),
			})
		);

		return {
			status: 'ok',
			data: {
				...data,
				current_week: [...data.current_week, ...mockCurrentWeek],
				previous_week: [...data.previous_week, ...mockPreviousWeek],
			},
		};
	}

	return result;
};
