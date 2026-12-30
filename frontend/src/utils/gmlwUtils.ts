import {
	PlayerResult,
	WeeklyPlayerScore,
	PreviousWeekPlayerScore,
	AnnotatedWeeklyPlayerScore,
	AnnotatedPreviousWeekPlayerScore,
} from 'types/gmlwResults.types';
export const getMinAttempts = (results: PlayerResult[]) =>
	Math.min(...results.filter((r) => r.game_status === 'won').map((r) => r.attempts_used));

export const getCurrentMinAvgPlayers = (currentWeek: WeeklyPlayerScore[]) => {
	const currentAvgMin = Math.min(
		...currentWeek.filter((p) => p.current_avg !== null).map((p) => p.current_avg!)
	);
	return currentWeek.filter((p) => p.current_avg === currentAvgMin).map((p) => p.display_name);
};

export const getLastWeekMinAvgPlayers = (lastWeek: PreviousWeekPlayerScore[]) => {
	const lastWeekMinAvg = Math.min(...lastWeek.map((p) => p.avg));
	return lastWeek.filter((p) => p.avg === lastWeekMinAvg).map((p) => p.display_name);
};

export const annotateResults = (
	results: PlayerResult[],
	min: number,
	currentAvgMinPlayers: string[],
	lastWeekAvgMinPlayers: string[]
) =>
	results.map((r) => ({
		...r,
		isLowest: r.game_status === 'won' && r.attempts_used === min,
		isWinning: currentAvgMinPlayers.includes(r.display_name),
		wonLastWeek: lastWeekAvgMinPlayers.includes(r.display_name),
	}));

export const getMinAttemptsPlayers = (results: PlayerResult[], min: number) =>
	results
		.filter((r) => r.game_status === 'won' && r.attempts_used === min)
		.map((r) => r.display_name);

export const annotateGmlwLeaderboard = (
	players: WeeklyPlayerScore[],
	currentAvgMinPlayers: string[],
	lastWeekAvgMinPlayers: string[],
	todayMinPlayers: string[],
	resultsVisible: boolean
): AnnotatedWeeklyPlayerScore[] =>
	players.map((player) => ({
		...player,
		isLowest: resultsVisible && todayMinPlayers.includes(player.display_name),
		isWinning: currentAvgMinPlayers.includes(player.display_name),
		wonLastWeek: lastWeekAvgMinPlayers.includes(player.display_name),
	}));

export const annotateGmlwPreviousWeek = (
	players: PreviousWeekPlayerScore[],
	lastWeekAvgMinPlayers: string[]
): AnnotatedPreviousWeekPlayerScore[] =>
	players.map((player) => ({
		...player,
		isLowest: false,
		isWinning: false,
		wonLastWeek: lastWeekAvgMinPlayers.includes(player.display_name),
	}));
