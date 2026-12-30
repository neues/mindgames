import type { ResultsResponse, PlayerResult } from 'types/gmlwResults.types';

export const mergeResultsMock = (
	data: ResultsResponse,
	mockPlayers: PlayerResult[],
	mockCompletedPlayers: string[],
	mockInProgressPlayers: string[]
): ResultsResponse => {
	return {
		...data,
		today: {
			...data.today,
			results: data.user_completed ? [...data.today.results, ...mockPlayers] : data.today.results,
			completed_players: [...data.today.completed_players, ...mockCompletedPlayers],
			in_progress_players: [...data.today.in_progress_players, ...mockInProgressPlayers],
		},
		yesterday: {
			...data.yesterday,
			results: [...data.yesterday.results, ...mockPlayers],
			completed_players: [...data.yesterday.completed_players, ...mockCompletedPlayers],
			in_progress_players: [...data.yesterday.in_progress_players],
		},
	};
};
