import { getRouteApi } from '@tanstack/react-router';
import { useLocale } from 'hooks/useLocale';
import MINIDailyResults from './MINIDailyResults';
import MiniWeekLeaderboard from './MiniWeekLeaderboard';
import { miniResultsPage, leaderboardContainer } from './MINIResults.css';
import { dayTitle } from './minidailyresults.css';
const routeApi = getRouteApi('/mini/results');

const MiniResults = () => {
	const {
		results: resultsData,
		leaderboard: leaderboardData,
		todayResults,
		yesterdayResults,
		currentWeekLeaderboard,
		previousWeekLeaderboard,
	} = routeApi.useLoaderData();
	const locale = useLocale();
	if (!resultsData) return <p>Results could not be loaded.</p>;

	const weekLabel = leaderboardData
		? `${new Date(leaderboardData.week_start + 'T00:00:00').toLocaleDateString(locale, { month: 'long', day: 'numeric' })} – ${new Date(leaderboardData.week_end + 'T00:00:00').toLocaleDateString(locale, { month: 'long', day: 'numeric' })}`
		: null;

	return (
		<div className={miniResultsPage}>
			<MINIDailyResults
				todayResults={todayResults}
				yesterdayResults={yesterdayResults}
			/>

			{leaderboardData && (
				<>
					<div className={leaderboardContainer}>
						<h3 className={dayTitle.today}>Weekly: {weekLabel}</h3>
						<MiniWeekLeaderboard
							players={currentWeekLeaderboard}
							week='currentWeek'
						/>
					</div>

					{leaderboardData.previous_week.length > 0 && (
						<div className={leaderboardContainer}>
							<h3 className={dayTitle.yesterday}>Previous Week</h3>
							<MiniWeekLeaderboard
								players={previousWeekLeaderboard}
								week='previousWeek'
							/>
						</div>
					)}
				</>
			)}
		</div>
	);
};

export default MiniResults;
