import type {
	MiniPlayerResult,
	MiniResultsResponse,
	MiniWeeklyPlayerTime,
	AnnotatedMiniPlayerResult,
	AnnotatedMiniWeeklyPlayerTime,
} from 'types/miniResults.types';

export const CELL_SIZE = 60;

export const getMinTime = (results: MiniPlayerResult[]): number => {
	if (results.length === 0) return Infinity;
	return Math.min(...results.map((r) => r.time_taken_seconds));
};

export const getCurrentMinAvgPlayers = (currentWeek: MiniWeeklyPlayerTime[]): string[] => {
	const validPlayers = currentWeek.filter((p) => p.average_time !== null);
	if (validPlayers.length === 0) return [];

	const currentAvgMin = Math.min(...validPlayers.map((p) => p.average_time!));
	return validPlayers.filter((p) => p.average_time === currentAvgMin).map((p) => p.display_name);
};

export const getLastWeekMinAvgPlayers = (lastWeek: MiniWeeklyPlayerTime[]): string[] => {
	const validPlayers = lastWeek.filter((p) => p.average_time !== null);
	if (validPlayers.length === 0) return [];

	const lastWeekMinAvg = Math.min(...validPlayers.map((p) => p.average_time!));
	return validPlayers.filter((p) => p.average_time === lastWeekMinAvg).map((p) => p.display_name);
};

export const annotateMiniResults = (
	results: MiniPlayerResult[],
	min: number,
	currentAvgMinPlayers: string[],
	lastWeekAvgMinPlayers: string[]
): AnnotatedMiniPlayerResult[] =>
	results.map((r) => ({
		...r,
		isLowest: r.time_taken_seconds === min,
		isWinning: currentAvgMinPlayers.includes(r.display_name),
		wonLastWeek: lastWeekAvgMinPlayers.includes(r.display_name),
	}));

export const mergeMiniResultsMock = (
	apiResults: MiniResultsResponse,
	mockResults: MiniResultsResponse
): MiniResultsResponse => {
	const mergeDay = (
		apiDay: MiniResultsResponse['today'],
		mockDay: MiniResultsResponse['today']
	) => ({
		...apiDay,
		results: [...apiDay.results, ...mockDay.results],
		completed_players: [
			...apiDay.completed_players,
			...mockDay.completed_players.filter((p) => !apiDay.completed_players.includes(p)),
		],
	});

	return {
		today: mergeDay(apiResults.today, mockResults.today),
		yesterday: mergeDay(apiResults.yesterday, mockResults.yesterday),
	};
};

export const annotateMiniLeaderboard = (
	players: MiniWeeklyPlayerTime[],
	currentAvgMinPlayers: string[],
	lastWeekAvgMinPlayers: string[]
): AnnotatedMiniWeeklyPlayerTime[] => {
	return players.map((player) => ({
		...player,
		isLowest: false, // Leaderboard sorts by average, not daily times
		isWinning: currentAvgMinPlayers.includes(player.display_name),
		wonLastWeek: lastWeekAvgMinPlayers.includes(player.display_name),
	}));
};
