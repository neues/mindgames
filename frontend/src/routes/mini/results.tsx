// oxlint-disable react/only-export-components
import { createFileRoute } from '@tanstack/react-router';
import { getMiniResults, getMiniLeaderboard } from 'api/miniCrossword';
import {
	getMinTime,
	getCurrentMinAvgPlayers,
	getLastWeekMinAvgPlayers,
	annotateMiniResults,
	annotateMiniLeaderboard,
} from 'utils/miniUtils';
import MiniResults from '../../components/MINI/results/MiniResults';

export const Route = createFileRoute('/mini/results')({
	loader: async () => {
		const [resultsResult, leaderboardResult] = await Promise.all([
			getMiniResults(),
			getMiniLeaderboard(),
		]);

		const results = resultsResult.status === 'ok' ? resultsResult.data : null;
		const leaderboard = leaderboardResult.status === 'ok' ? leaderboardResult.data : null;

		const todayMin = results ? getMinTime(results.today.results) : Infinity;
		const yesterdayMin = results ? getMinTime(results.yesterday.results) : Infinity;

		const currentAvgMinPlayers = leaderboard
			? getCurrentMinAvgPlayers(leaderboard.current_week)
			: [];
		const lastWeekAvgMinPlayers = leaderboard
			? getLastWeekMinAvgPlayers(leaderboard.previous_week)
			: [];

		return {
			results,
			leaderboard,
			todayResults: results
				? annotateMiniResults(
						results.today.results,
						todayMin,
						currentAvgMinPlayers,
						lastWeekAvgMinPlayers
					)
				: [],
			yesterdayResults: results
				? annotateMiniResults(
						results.yesterday.results,
						yesterdayMin,
						currentAvgMinPlayers,
						lastWeekAvgMinPlayers
					)
				: [],
			currentWeekLeaderboard: leaderboard
				? annotateMiniLeaderboard(
						leaderboard.current_week,
						currentAvgMinPlayers,
						lastWeekAvgMinPlayers
					)
				: [],
			previousWeekLeaderboard: leaderboard
				? annotateMiniLeaderboard(
						leaderboard.previous_week,
						currentAvgMinPlayers,
						lastWeekAvgMinPlayers
					)
				: [],
		};
	},
	component: RouteComponent,
});

function RouteComponent() {
	return <MiniResults />;
}
