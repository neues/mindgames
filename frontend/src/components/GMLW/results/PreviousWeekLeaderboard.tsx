import { getRouteApi } from '@tanstack/react-router';
import WinIndicator from 'components/shared/winIndicators/WinIndicator';
import { leaderboardTable, wonLastWeekRow, winIndicatorColumn } from './leaderboardtable.css.ts';

const routeApi = getRouteApi('/gmlw/results');

const PreviousWeekLeaderboard = () => {
	const { leaderboard, lastWeekAvgMinPlayers } = routeApi.useLoaderData({
		select: (d) => ({
			leaderboard: d.leaderboard,
			lastWeekAvgMinPlayers: d.lastWeekAvgMinPlayers,
		}),
	});

	if (!leaderboard || leaderboard.previous_week.length === 0) return null;

	return (
		<table className={leaderboardTable}>
			<thead>
				<tr>
					<th
						className={winIndicatorColumn}
						aria-label='win descriptors'
					></th>
					<th>Player</th>
					<th>Avg</th>
					<th>Total</th>
				</tr>
			</thead>
			<tbody>
				{leaderboard.previous_week.map((player) => (
					<tr
						key={player.display_name}
						className={
							lastWeekAvgMinPlayers.includes(player.display_name) ? wonLastWeekRow : undefined
						}
					>
						<td className={winIndicatorColumn}>
							{lastWeekAvgMinPlayers.includes(player.display_name) && (
								<WinIndicator variant='GMLWwonLastWeek' />
							)}
						</td>
						<td>{player.display_name}</td>
						<td>{player.qualified ? player.avg : `${player.avg}*`}</td>
						<td>{player.qualified ? player.total_guesses : `${player.total_guesses}*`}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
};

export default PreviousWeekLeaderboard;
