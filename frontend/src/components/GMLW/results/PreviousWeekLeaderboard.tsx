import type { ReactNode } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import WinIndicator from 'components/shared/winIndicators/WinIndicator';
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
	const { leaderboard, lastWeekAvgMinPlayers } = routeApi.useLoaderData({
		select: (d) => ({
			leaderboard: d.leaderboard,
			lastWeekAvgMinPlayers: d.lastWeekAvgMinPlayers,
		}),
	});

	if (!leaderboard || leaderboard.previous_week.length === 0) return null;

	return (
		<LeaderboardTable
			variant='gmlwPreviousWeek'
			title={title}
			winningRowClassName={wonLastWeekRow}
			rowClassName={leaderboardRow}
			winIndicatorColumnClassName={winIndicatorColumn}
			players={leaderboard.previous_week}
			isWinning={(player) => lastWeekAvgMinPlayers.includes(player.display_name)}
			renderWinIndicator={(player) =>
				lastWeekAvgMinPlayers.includes(player.display_name) && (
					<WinIndicator variant='GMLWwonLastWeek' />
				)
			}
			renderAvg={(player) => (player.qualified ? player.avg : `${player.avg}*`)}
			renderTotal={(player) =>
				player.qualified ? player.total_guesses : `${player.total_guesses}*`
			}
		/>
	);
};

export default PreviousWeekLeaderboard;
