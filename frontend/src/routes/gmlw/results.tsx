// oxlint-disable react/only-export-components
import { createFileRoute } from '@tanstack/react-router';
import Results from '../../components/GMLW/results/Results';
import { gmlwResultsPage } from '../../components/GMLW/results/results.css';
import { getResults, getLeaderboard, getStats } from 'api/gmlw';
import {
	getMinAttempts,
	getCurrentMinAvgPlayers,
	getLastWeekMinAvgPlayers,
	annotateResults,
} from 'utils/gmlwUtils';

export const Route = createFileRoute('/gmlw/results')({
	loader: async () => {
		const [resultsResult, leaderboardResult] = await Promise.all([getResults(), getLeaderboard()]);

		const results = resultsResult.status === 'ok' ? resultsResult.data : null;
		const leaderboard = leaderboardResult.status === 'ok' ? leaderboardResult.data : null;

		const statsResult = results?.user_completed ? await getStats() : null;
		const stats = statsResult?.status === 'ok' ? statsResult.data : null;

		const todayMin = results ? getMinAttempts(results.today.results) : Infinity;
		const yesterdayMin = results ? getMinAttempts(results.yesterday.results) : Infinity;
		const currentAvgMinPlayers = leaderboard
			? getCurrentMinAvgPlayers(leaderboard.current_week)
			: [];
		const lastWeekAvgMinPlayers = leaderboard
			? getLastWeekMinAvgPlayers(leaderboard.previous_week)
			: [];

		return {
			results,
			leaderboard,
			stats,
			todayResults: results
				? annotateResults(
						results.today.results,
						todayMin,
						currentAvgMinPlayers,
						lastWeekAvgMinPlayers
					)
				: [],
			yesterdayResults: results
				? annotateResults(
						results.yesterday.results,
						yesterdayMin,
						currentAvgMinPlayers,
						lastWeekAvgMinPlayers
					)
				: [],
			currentAvgMinPlayers,
			lastWeekAvgMinPlayers,
		};
	},
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<div className={gmlwResultsPage}>
			<Results />
		</div>
	);
}
