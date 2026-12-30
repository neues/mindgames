import type { ReactNode } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import WinIndicators from 'components/shared/winIndicators/WinIndicators';
import LeaderboardTable from 'components/shared/leaderboard/LeaderboardTable';
import {
	leaderboardRow,
	wonLastWeekRow,
	winIndicatorColumn,
} from 'components/shared/leaderboard/leaderboard.css';

const routeApi = getRouteApi('/gmlw/results');

interface PreviousWeekLeaderboardProps {
	title?: ReactNode;
}

const PreviousWeekLeaderboard = ({ title }: PreviousWeekLeaderboardProps) => {
	const { previousWeekLeaderboard } = routeApi.useLoaderData({
		select: (d) => ({ previousWeekLeaderboard: d.previousWeekLeaderboard }),
	});

	if (previousWeekLeaderboard.length === 0) return null;

	return (
		<LeaderboardTable
			variant='gmlwPreviousWeek'
			title={title}
			winningRowClassName={wonLastWeekRow}
			rowClassName={leaderboardRow}
			winIndicatorColumnClassName={winIndicatorColumn}
			players={previousWeekLeaderboard}
			isWinning={(player) => player.wonLastWeek}
			renderWinIndicator={(player) => (
				<WinIndicators
					isLowest={player.isLowest}
					isWinning={player.isWinning}
					wonLastWeek={player.wonLastWeek}
					theme='GMLW'
				/>
			)}
			renderAvg={(player) => (player.qualified ? player.avg : `${player.avg}*`)}
			renderTotal={(player) =>
				player.qualified ? player.total_guesses : `${player.total_guesses}*`
			}
		/>
	);
};

export default PreviousWeekLeaderboard;
