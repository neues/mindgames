import { getRouteApi } from '@tanstack/react-router';
import ResultsGrid from './ResultsGrid';
import { gmlwResultsHeader, resultsPageH3 } from './results.css';
import { resultsList, resultsCardMessage } from 'components/index/gmlwresultscard.css';
import { useLocale } from 'hooks/useLocale';
import Stats from './Stats';
import CurrentWeekLeaderboard from './CurrentWeekLeaderboard';
import PreviousWeekLeaderboard from './PreviousWeekLeaderboard';

const routeApi = getRouteApi('/gmlw/results');

const Results = () => {
	const {
		results: resultsData,
		leaderboard: leaderboardData,
		stats,
		todayResults,
		yesterdayResults,
	} = routeApi.useLoaderData();
	const locale = useLocale();
	if (!resultsData) return <p>Results could not be loaded.</p>;

	const { today, yesterday, user_completed } = resultsData;

	const todayLabel = new Date(today.date).toLocaleDateString(locale, {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
	});

	const yesterdayLabel = new Date(yesterday.date).toLocaleDateString(locale, {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
	});

	const weekLabel = leaderboardData
		? `${new Date(leaderboardData.week_start).toLocaleDateString(locale, { month: 'long', day: 'numeric' })} – ${new Date(leaderboardData.week_end).toLocaleDateString(locale, { month: 'long', day: 'numeric' })}`
		: null;

	return (
		<>
			<h2 className={gmlwResultsHeader}>Results</h2>
			{user_completed && stats && <Stats statsData={stats} />}

			<h3 className={resultsPageH3}>{todayLabel}</h3>
			{!user_completed && <p>{"You haven't guessed today's word yet."}</p>}
			{user_completed && today.results.length > 0 && (
				<div className={resultsList}>
					{todayResults.map((result) => (
						<ResultsGrid
							key={result.display_name}
							result={result}
							isLowest={result.isLowest}
							isWinning={result.isWinning}
							wonLastWeek={result.wonLastWeek}
						/>
					))}
				</div>
			)}
			{today.in_progress_players.length > 0 && (
				<p className={resultsCardMessage}>In progress: {today.in_progress_players.join(', ')}</p>
			)}
			{!user_completed && today.completed_players.length > 0 && (
				<p>Completed: {today.completed_players.join(', ')}.</p>
			)}

			<h3 className={resultsPageH3}>{yesterdayLabel}</h3>
			{yesterday.results.length > 0 ? (
				<div className={resultsList}>
					{yesterdayResults.map((result) => (
						<ResultsGrid
							key={result.display_name}
							result={result}
							isLowest={result.isLowest}
							isWinning={result.isWinning}
							wonLastWeek={result.wonLastWeek}
						/>
					))}
				</div>
			) : (
				<p>No results for yesterday.</p>
			)}

			{leaderboardData && (
				<>
					<h3 className={resultsPageH3}>Weekly: {weekLabel}</h3>
					<CurrentWeekLeaderboard />

					{leaderboardData.previous_week.length > 0 && (
						<>
							<h3 className={resultsPageH3}>Previous Week</h3>
							<PreviousWeekLeaderboard />
						</>
					)}
				</>
			)}
		</>
	);
};

export default Results;
