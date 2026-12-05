import { getRouteApi } from '@tanstack/react-router';
import { gameCard } from './gamecard.css';
import MINIDailyResults from 'components/MINI/results/MINIDailyResults';
const routeApi = getRouteApi('/');

const MINIResultsCard = () => {
	const { miniResults } = routeApi.useLoaderData();
	if (!miniResults) {
		return;
	}
	return (
		<div className={gameCard}>
			<MINIDailyResults
				todayResults={miniResults.today.results}
				yesterdayResults={miniResults.yesterday.results}
			/>
		</div>
	);
};

export default MINIResultsCard;
