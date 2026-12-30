import { apiFetch } from './isomorphicFetch';
import { fetchResult, type ApiResult } from './apiResult';
import { LeaderboardResponse, ResultsResponse, StatsResponse } from 'types/gmlwResults.types';
import { API_BASE_URL } from './config';
import type { GameStateResponse, GuessResponse } from 'types/guess.types';

export const getGameState = (): Promise<ApiResult<GameStateResponse>> =>
	fetchResult(() => apiFetch('/game-state', { method: 'GET' }));

export const submitGuess = async (
	guess: string,
	gameDate: string | null
): Promise<GuessResponse> => {
	try {
		const response = await fetch(`${API_BASE_URL}/guess`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			credentials: 'include',
			body: JSON.stringify({
				guess,
				game_date: gameDate,
			}),
		});

		if (!response.ok) {
			throw new Error(`Response.status: ${response.status}`);
		}

		return (await response.json()) as GuessResponse;
	} catch (error) {
		// oxlint-disable-next-line no-console
		console.error(error);
		throw error;
	}
};

export const getResults = async (limit?: number): Promise<ApiResult<ResultsResponse>> => {
	const params = new URLSearchParams();
	if (limit !== undefined) {
		params.set('limit', String(limit));
	}
	const resultsPath = `/results${params.size ? `?${params}` : ''}`;

	const result = await fetchResult<ResultsResponse>(() => apiFetch(resultsPath, { method: 'GET' }));

	if (result.status === 'ok' && import.meta.env.VITE_MOCK_RESULTS === 'true') {
		const { mockPlayers, mockCompletedPlayers, mockInProgressPlayers } =
			await import('../tests/mocks/GMLW/mockResults');
		const { mergeResultsMock } = await import('../utils/mergeResultsMock');
		return {
			status: 'ok',
			data: mergeResultsMock(result.data, mockPlayers, mockCompletedPlayers, mockInProgressPlayers),
		};
	}

	return result;
};

export const getStats = (): Promise<ApiResult<StatsResponse>> =>
	fetchResult(() => apiFetch('/stats', { method: 'GET' }));

export const getLeaderboard = async (): Promise<ApiResult<LeaderboardResponse>> => {
	const result = await fetchResult<LeaderboardResponse>(() =>
		apiFetch('/leaderboard', { method: 'GET', credentials: 'include' })
	);

	if (result.status === 'ok' && import.meta.env.VITE_MOCK_RESULTS === 'true') {
		const { mockLeaderboard } = await import('../tests/mocks/GMLW/mockLeaderboard');
		const data = result.data;
		const weekStart = new Date(data.week_start);

		const mockPlayers = mockLeaderboard.current_week.map((player) => ({
			...player,
			daily_scores: player.daily_scores.map((ds, j) => ({
				...ds,
				date: new Date(weekStart.getTime() + j * 86400000).toISOString().split('T')[0],
			})),
		}));

		return {
			status: 'ok',
			data: {
				...data,
				current_week: [...data.current_week, ...mockPlayers],
				previous_week: [...data.previous_week, ...mockLeaderboard.previous_week],
			},
		};
	}
	return result;
};

export const devResetGame = async (): Promise<void> => {
	await fetch(`${API_BASE_URL}/dev/reset`, {
		method: 'POST',
		credentials: 'include',
	});
};
